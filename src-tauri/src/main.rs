// Prevents additional console window on Windows in release
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use serde::{Deserialize, Serialize};
use std::path::PathBuf;
use std::process::Stdio;
use tauri::api::process::{Command, CommandEvent};
use tauri::{AppHandle, Manager};

#[derive(Clone, Serialize)]
struct TranscriptionProgress {
    status: String,
    progress: u32,
    segment: Option<String>,
}

#[derive(Clone, Serialize)]
struct TranscriptionResult {
    success: bool,
    text: String,
    error: Option<String>,
    duration_ms: u64,
}

#[derive(Clone, Deserialize)]
struct TranscribeOptions {
    model: String,
    language: Option<String>,
    translate: bool,
    timestamps: bool,
}

/// Get the path to the models directory
fn get_models_dir(app: &AppHandle) -> PathBuf {
    app.path_resolver()
        .app_data_dir()
        .expect("Failed to get app data dir")
        .join("models")
}

/// Get the path to a specific model file
fn get_model_path(app: &AppHandle, model: &str) -> PathBuf {
    get_models_dir(app).join(format!("ggml-{}.bin", model))
}

/// Check if a model is downloaded
#[tauri::command]
async fn check_model(app: AppHandle, model: String) -> bool {
    get_model_path(&app, &model).exists()
}

/// List available models
#[tauri::command]
async fn list_models(app: AppHandle) -> Vec<String> {
    let models_dir = get_models_dir(&app);
    let mut models = Vec::new();

    if let Ok(entries) = std::fs::read_dir(models_dir) {
        for entry in entries.flatten() {
            let path = entry.path();
            if let Some(name) = path.file_stem() {
                let name = name.to_string_lossy();
                if name.starts_with("ggml-") && path.extension().map_or(false, |e| e == "bin") {
                    models.push(name.strip_prefix("ggml-").unwrap_or(&name).to_string());
                }
            }
        }
    }

    models
}

/// Transcribe an audio file using whisper.cpp
#[tauri::command]
async fn transcribe(
    app: AppHandle,
    window: tauri::Window,
    file_path: String,
    options: TranscribeOptions,
) -> Result<TranscriptionResult, String> {
    let start_time = std::time::Instant::now();

    // Emit initial progress
    let _ = window.emit(
        "transcription-progress",
        TranscriptionProgress {
            status: "Initializing...".to_string(),
            progress: 0,
            segment: None,
        },
    );

    // Check if model exists
    let model_path = get_model_path(&app, &options.model);
    if !model_path.exists() {
        return Err(format!(
            "Model '{}' not found. Please download it first.",
            options.model
        ));
    }

    // Build whisper arguments
    let mut args = vec![
        "-m".to_string(),
        model_path.to_string_lossy().to_string(),
        "-f".to_string(),
        file_path.clone(),
        "-otxt".to_string(),
        "--no-prints".to_string(),
    ];

    // Add optional language
    if let Some(lang) = &options.language {
        args.push("-l".to_string());
        args.push(lang.clone());
    }

    // Add translate flag
    if options.translate {
        args.push("-tr".to_string());
    }

    // Add timestamps
    if options.timestamps {
        args.push("--output-txt".to_string());
    }

    let _ = window.emit(
        "transcription-progress",
        TranscriptionProgress {
            status: "Loading model...".to_string(),
            progress: 10,
            segment: None,
        },
    );

    // Run whisper as a sidecar
    let (mut rx, _child) = Command::new_sidecar("whisper")
        .map_err(|e| format!("Failed to start whisper: {}", e))?
        .args(&args)
        .spawn()
        .map_err(|e| format!("Failed to spawn whisper process: {}", e))?;

    let mut output_text = String::new();
    let mut progress = 20;

    // Process output
    while let Some(event) = rx.recv().await {
        match event {
            CommandEvent::Stdout(line) => {
                output_text.push_str(&line);
                output_text.push('\n');

                // Update progress based on output
                progress = (progress + 5).min(90);

                let _ = window.emit(
                    "transcription-progress",
                    TranscriptionProgress {
                        status: "Transcribing...".to_string(),
                        progress,
                        segment: Some(line),
                    },
                );
            }
            CommandEvent::Stderr(line) => {
                // Log stderr but don't fail
                eprintln!("Whisper stderr: {}", line);
            }
            CommandEvent::Error(error) => {
                return Err(format!("Whisper error: {}", error));
            }
            CommandEvent::Terminated(payload) => {
                if payload.code != Some(0) {
                    return Err(format!(
                        "Whisper exited with code: {:?}",
                        payload.code
                    ));
                }
            }
            _ => {}
        }
    }

    let _ = window.emit(
        "transcription-progress",
        TranscriptionProgress {
            status: "Complete!".to_string(),
            progress: 100,
            segment: None,
        },
    );

    let duration = start_time.elapsed();

    Ok(TranscriptionResult {
        success: true,
        text: output_text.trim().to_string(),
        error: None,
        duration_ms: duration.as_millis() as u64,
    })
}

/// Convert audio/video to WAV format for whisper processing
#[tauri::command]
async fn convert_to_wav(
    window: tauri::Window,
    input_path: String,
    output_path: String,
) -> Result<String, String> {
    let _ = window.emit(
        "transcription-progress",
        TranscriptionProgress {
            status: "Converting audio...".to_string(),
            progress: 5,
            segment: None,
        },
    );

    // Use ffmpeg to convert to 16kHz mono WAV (required by whisper)
    let output = std::process::Command::new("ffmpeg")
        .args([
            "-i",
            &input_path,
            "-ar",
            "16000",
            "-ac",
            "1",
            "-c:a",
            "pcm_s16le",
            "-y",
            &output_path,
        ])
        .stdout(Stdio::piped())
        .stderr(Stdio::piped())
        .output()
        .map_err(|e| format!("Failed to run ffmpeg: {}", e))?;

    if !output.status.success() {
        let stderr = String::from_utf8_lossy(&output.stderr);
        return Err(format!("FFmpeg conversion failed: {}", stderr));
    }

    Ok(output_path)
}

/// Download a whisper model
#[tauri::command]
async fn download_model(
    app: AppHandle,
    window: tauri::Window,
    model: String,
) -> Result<String, String> {
    let models_dir = get_models_dir(&app);

    // Create models directory if it doesn't exist
    std::fs::create_dir_all(&models_dir)
        .map_err(|e| format!("Failed to create models directory: {}", e))?;

    let model_path = get_model_path(&app, &model);

    // Model URLs from Hugging Face
    let url = format!(
        "https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-{}.bin",
        model
    );

    let _ = window.emit(
        "download-progress",
        serde_json::json!({
            "status": format!("Downloading {} model...", model),
            "progress": 0
        }),
    );

    // Download using reqwest (would need to add the dependency)
    // For now, we'll use curl as a fallback
    let output = std::process::Command::new("curl")
        .args([
            "-L",
            "-o",
            &model_path.to_string_lossy(),
            "--progress-bar",
            &url,
        ])
        .output()
        .map_err(|e| format!("Failed to download model: {}", e))?;

    if !output.status.success() {
        return Err("Model download failed".to_string());
    }

    let _ = window.emit(
        "download-progress",
        serde_json::json!({
            "status": "Download complete!",
            "progress": 100
        }),
    );

    Ok(model_path.to_string_lossy().to_string())
}

fn main() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![
            transcribe,
            convert_to_wav,
            check_model,
            list_models,
            download_model,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
