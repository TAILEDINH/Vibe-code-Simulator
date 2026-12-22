mod steam;
mod storage;
mod window_ops;

use std::fs;
use std::path::PathBuf;
use std::sync::Mutex;
use std::time::Duration;
use tauri::{AppHandle, Manager, RunEvent, State};

use crate::steam::SteamManager;
use crate::storage::resolve_app_data_dir;
use crate::window_ops::apply_startup_window_settings;

struct AuditReportTarget(Mutex<Option<PathBuf>>);

#[tauri::command]
fn tauri_get_audit_mode(target: State<AuditReportTarget>) -> bool {
    target
        .0
        .lock()
        .map(|g| g.is_some())
        .unwrap_or(false)
}

#[tauri::command]
fn tauri_finish_audit(
    app: AppHandle,
    target: State<AuditReportTarget>,
    report_json: String,
) -> Result<bool, String> {
    let path_opt = target.0.lock().map_err(|e| e.to_string())?.clone();
    let Some(report_path) = path_opt else {
        return Err("Audit mode is not active.".to_string());
    };
    if let Some(parent) = report_path.parent() {
        fs::create_dir_all(parent).map_err(|e| e.to_string())?;
    }
    fs::write(&report_path, report_json.as_bytes()).map_err(|e| e.to_string())?;
    app.exit(0);
    Ok(true)
}

fn parse_audit_report_arg() -> Option<PathBuf> {
    std::env::args()
        .find(|a| a.starts_with("--tauri-audit="))
        .map(|a| PathBuf::from(a.trim_start_matches("--tauri-audit=")))
}

fn is_isolated_test_run(audit_path: &Option<PathBuf>) -> bool {
    audit_path.is_some()
        || std::env::var("VIBE_CODE_USER_DATA_DIR")
            .map(|v| !v.trim().is_empty())
            .unwrap_or(false)
        || std::env::var("AIFACTORY_USER_DATA_DIR")
            .map(|v| !v.trim().is_empty())
            .unwrap_or(false)
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let audit_report_path = parse_audit_report_arg();
    let isolated = is_isolated_test_run(&audit_report_path);

    let mut builder = tauri::Builder::default().plugin(tauri_plugin_opener::init());

    if !isolated {
        builder = builder.plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| {
            if let Some(win) = app.get_webview_window("main") {
                let _ = win.unminimize();
                let _ = win.show();
                let _ = win.set_focus();
            }
        }));
    }

    let app = builder
        .manage(AuditReportTarget(Mutex::new(audit_report_path)))
        .setup(|app| {
            let identifier = app.config().identifier.clone();
            let auto_cloud_dir = resolve_app_data_dir(app.handle())
                .map(|p| p.join("saves").to_string_lossy().to_string())
                .unwrap_or_else(|_| format!("%APPDATA%/{identifier}/saves"));

            let steam_mgr = SteamManager::init(auto_cloud_dir);
            let steam_initialized = steam_mgr.get_status().initialized;
            app.manage(steam_mgr);

            if steam_initialized {
                let handle = app.handle().clone();
                std::thread::spawn(move || loop {
                    std::thread::sleep(Duration::from_millis(100));
                    if let Some(mgr) = handle.try_state::<SteamManager>() {
                        mgr.run_callbacks();
                    } else {
                        break;
                    }
                });
            }

            apply_startup_window_settings(app.handle());

            // Safety fallback: reveal window after 2.5s even if frontend fails early
            let fallback_handle = app.handle().clone();
            std::thread::spawn(move || {
                std::thread::sleep(Duration::from_millis(2500));
                if let Some(win) = fallback_handle.get_webview_window("main") {
                    if !win.is_visible().unwrap_or(true) {
                        let _ = win.show();
                    }
                }
            });

            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            storage::storage_hydrate_all,
            storage::storage_read_save,
            storage::storage_write_save,
            storage::storage_clear_save,
            storage::storage_get_save_path,
            storage::slots_read_index,
            storage::slots_write_index,
            storage::slots_read_slot,
            storage::slots_read_slot_backup,
            storage::slots_write_slot,
            storage::slots_delete_slot,
            storage::slots_export_dialog,
            storage::slots_import_dialog,
            storage::settings_read,
            storage::settings_write,
            window_ops::window_apply_display,
            window_ops::window_toggle_fullscreen,
            window_ops::window_show,
            window_ops::app_quit,
            window_ops::open_external_url,
            steam::steam_get_status,
            steam::steam_run_callbacks,
            steam::steam_unlock_achievement,
            steam::steam_get_achievement,
            tauri_get_audit_mode,
            tauri_finish_audit,
        ])
        .build(tauri::generate_context!())
        .expect("error while building Vibe Code Simulator Tauri application");

    app.run(|app_handle, event| {
        if matches!(event, RunEvent::Exit) {
            if let Some(mgr) = app_handle.try_state::<SteamManager>() {
                mgr.shutdown();
            }
        }
    });
}
