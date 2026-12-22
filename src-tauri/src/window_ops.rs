use serde::{Deserialize, Serialize};
use tauri::{AppHandle, LogicalSize, Manager, Size};
use tauri_plugin_opener::OpenerExt;

use crate::storage::{read_json_safe, resolve_app_data_dir, settings_file_path};

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DisplayOptions {
    pub window_mode: String,
    pub resolution: String,
}

#[derive(Debug, Clone, Serialize)]
pub struct DisplayApplyResult {
    pub ok: bool,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
struct StartupSettings {
    window_mode: Option<String>,
    resolution: Option<String>,
}

fn parse_resolution(res: &str) -> Option<(u32, u32)> {
    let mut parts = res.trim().split('x');
    let w: u32 = parts.next()?.parse().ok()?;
    let h: u32 = parts.next()?.parse().ok()?;
    if parts.next().is_some() {
        return None;
    }
    Some((w.clamp(1024, 3840), h.clamp(680, 2160)))
}

pub fn apply_startup_window_settings(app: &AppHandle) {
    let Some(win) = app.get_webview_window("main") else {
        return;
    };
    let Ok(base_dir) = resolve_app_data_dir(app) else {
        return;
    };
    let Some(raw) = read_json_safe(&settings_file_path(&base_dir), false) else {
        return;
    };
    let Ok(parsed) = serde_json::from_str::<StartupSettings>(&raw) else {
        return;
    };

    if let Some(res) = parsed.resolution.as_deref().and_then(parse_resolution) {
        let _ = win.set_size(Size::Logical(LogicalSize::new(res.0 as f64, res.1 as f64)));
        let _ = win.center();
    }

    if matches!(
        parsed.window_mode.as_deref(),
        Some("fullscreen") | Some("borderless")
    ) {
        let _ = win.set_fullscreen(true);
    }
}

#[tauri::command]
pub fn window_apply_display(app: AppHandle, opts: DisplayOptions) -> DisplayApplyResult {
    let Some(win) = app.get_webview_window("main") else {
        return DisplayApplyResult { ok: false };
    };

    let mode = opts.window_mode.as_str();
    if mode == "fullscreen" || mode == "borderless" {
        let ok = win.set_fullscreen(true).is_ok();
        return DisplayApplyResult { ok };
    }

    if win.is_fullscreen().unwrap_or(false) {
        let _ = win.set_fullscreen(false);
    }

    if let Some((rw, rh)) = parse_resolution(&opts.resolution) {
        let _ = win.set_size(Size::Logical(LogicalSize::new(rw as f64, rh as f64)));
        let _ = win.center();
    }

    DisplayApplyResult { ok: true }
}

#[tauri::command]
pub fn window_toggle_fullscreen(app: AppHandle) -> Result<bool, String> {
    let win = app
        .get_webview_window("main")
        .ok_or_else(|| "Main window not found".to_string())?;
    let next = !win.is_fullscreen().unwrap_or(false);
    win.set_fullscreen(next).map_err(|e| e.to_string())?;
    Ok(next)
}

#[tauri::command]
pub fn window_show(app: AppHandle) -> Result<(), String> {
    if let Some(win) = app.get_webview_window("main") {
        win.show().map_err(|e| e.to_string())?;
        let _ = win.set_focus();
    }
    Ok(())
}

#[tauri::command]
pub fn app_quit(app: AppHandle) {
    app.exit(0);
}

#[tauri::command]
pub fn open_external_url(app: AppHandle, url: String) -> Result<(), String> {
    let trimmed = url.trim();
    if trimmed.is_empty() || trimmed.len() > 2048 {
        return Err("Invalid external URL length.".to_string());
    }
    if trimmed.chars().any(|c| c.is_control() || c.is_whitespace()) {
        return Err("External URL must not contain whitespace or control characters.".to_string());
    }
    let after_scheme = if let Some(rest) = trimmed.strip_prefix("https://") {
        rest
    } else if let Some(rest) = trimmed.strip_prefix("http://") {
        rest
    } else {
        return Err("Only http/https external URLs are permitted.".to_string());
    };
    let host = after_scheme
        .split(['/', '?', '#'])
        .next()
        .unwrap_or("");
    if host.is_empty() {
        return Err("External URL must include a valid host.".to_string());
    }
    app.opener()
        .open_url(trimmed, None::<&str>)
        .map_err(|e| format!("Failed to open URL: {e}"))
}
