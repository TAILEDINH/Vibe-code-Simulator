use libloading::Library;
use serde::Serialize;
use std::ffi::{CStr, CString};
use std::os::raw::{c_char, c_void};
use std::sync::{Arc, Mutex};
use tauri::State;

/// Dynamic Steamworks integration layer.
///
/// Loads `steam_api64.dll` at runtime when packaged for Steam. When `steam_api64.dll`
/// is absent (local dev, offline standalone builds, or unit tests) or when the Steam
/// client is not running, the game continues cleanly with graceful fallback.
#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SteamStatus {
    pub available: bool,
    pub initialized: bool,
    pub reason: String,
    pub steam_id: Option<String>,
    pub persona_name: Option<String>,
    pub overlay_enabled: bool,
    pub auto_cloud_dir: String,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SteamAchievementResult {
    pub ok: bool,
    pub unlocked: bool,
    pub error: Option<String>,
}

struct LoadedSteamApi {
    _lib: Library,
    shutdown_fn: unsafe extern "C" fn(),
    run_callbacks_fn: unsafe extern "C" fn(),
    steam_user_stats_fn: Option<unsafe extern "C" fn() -> *mut c_void>,
    set_achievement_fn: Option<unsafe extern "C" fn(*mut c_void, *const c_char) -> bool>,
    get_achievement_fn: Option<unsafe extern "C" fn(*mut c_void, *const c_char, *mut bool) -> bool>,
    store_stats_fn: Option<unsafe extern "C" fn(*mut c_void) -> bool>,
}

// Safety: SteamAPI C entrypoints are invoked behind a synchronized Mutex.
unsafe impl Send for LoadedSteamApi {}
unsafe impl Sync for LoadedSteamApi {}

pub struct SteamManager {
    inner: Arc<Mutex<SteamInner>>,
}

struct SteamInner {
    api: Option<LoadedSteamApi>,
    status: SteamStatus,
}

impl SteamManager {
    pub fn init(auto_cloud_dir: String) -> Self {
        let mut status = SteamStatus {
            available: false,
            initialized: false,
            reason: "steam_api64.dll not bundled (standalone / local mode)".to_string(),
            steam_id: None,
            persona_name: None,
            overlay_enabled: false,
            auto_cloud_dir,
        };

        let api = unsafe { Self::try_load_and_init(&mut status) };
        Self {
            inner: Arc::new(Mutex::new(SteamInner { api, status })),
        }
    }

    unsafe fn try_load_and_init(status: &mut SteamStatus) -> Option<LoadedSteamApi> {
        let exe_dir = match std::env::current_exe().ok().and_then(|p| p.parent().map(|d| d.to_path_buf())) {
            Some(dir) => dir,
            None => return None,
        };
        let dll_path = exe_dir.join("steam_api64.dll");
        if !dll_path.is_file() {
            return None;
        }
        let lib = match Library::new(&dll_path) {
            Ok(l) => l,
            Err(_) => return None,
        };
        status.available = true;

        // Support Steamworks SDK 1.59+ SteamAPI_InitFlat or classic SteamAPI_Init
        let init_ok = if let Ok(init_flat) =
            lib.get::<unsafe extern "C" fn(*mut c_char) -> i32>(b"SteamAPI_InitFlat\0")
        {
            let mut err_buf = [0 as c_char; 1024];
            init_flat(err_buf.as_mut_ptr()) == 0
        } else if let Ok(init_legacy) = lib.get::<unsafe extern "C" fn() -> bool>(b"SteamAPI_Init\0")
        {
            init_legacy()
        } else {
            status.reason = "SteamAPI_Init entrypoint missing in steam_api64.dll".to_string();
            return None;
        };

        if !init_ok {
            status.reason = "Steam client not running or steam_appid.txt missing".to_string();
            return None;
        }

        let shutdown_fn: unsafe extern "C" fn() = match lib.get(b"SteamAPI_Shutdown\0") {
            Ok(s) => *s,
            Err(_) => return None,
        };
        let run_callbacks_fn: unsafe extern "C" fn() = match lib.get(b"SteamAPI_RunCallbacks\0") {
            Ok(s) => *s,
            Err(_) => return None,
        };

        let steam_user_fn = lib
            .get::<unsafe extern "C" fn() -> *mut c_void>(b"SteamAPI_SteamUser_v023\0")
            .ok()
            .map(|s| *s);
        let get_steam_id_fn = lib
            .get::<unsafe extern "C" fn(*mut c_void) -> u64>(b"SteamAPI_ISteamUser_GetSteamID\0")
            .ok()
            .map(|s| *s);

        let steam_friends_fn = lib
            .get::<unsafe extern "C" fn() -> *mut c_void>(b"SteamAPI_SteamFriends_v017\0")
            .ok()
            .map(|s| *s);
        let get_persona_name_fn = lib
            .get::<unsafe extern "C" fn(*mut c_void) -> *const c_char>(
                b"SteamAPI_ISteamFriends_GetPersonaName\0",
            )
            .ok()
            .map(|s| *s);

        let steam_user_stats_fn = lib
            .get::<unsafe extern "C" fn() -> *mut c_void>(b"SteamAPI_SteamUserStats_v012\0")
            .ok()
            .map(|s| *s);
        let set_achievement_fn = lib
            .get::<unsafe extern "C" fn(*mut c_void, *const c_char) -> bool>(
                b"SteamAPI_ISteamUserStats_SetAchievement\0",
            )
            .ok()
            .map(|s| *s);
        let get_achievement_fn = lib
            .get::<unsafe extern "C" fn(*mut c_void, *const c_char, *mut bool) -> bool>(
                b"SteamAPI_ISteamUserStats_GetAchievement\0",
            )
            .ok()
            .map(|s| *s);
        let store_stats_fn = lib
            .get::<unsafe extern "C" fn(*mut c_void) -> bool>(
                b"SteamAPI_ISteamUserStats_StoreStats\0",
            )
            .ok()
            .map(|s| *s);

        let steam_utils_fn = lib
            .get::<unsafe extern "C" fn() -> *mut c_void>(b"SteamAPI_SteamUtils_v010\0")
            .ok()
            .map(|s| *s);
        let is_overlay_enabled_fn = lib
            .get::<unsafe extern "C" fn(*mut c_void) -> bool>(
                b"SteamAPI_ISteamUtils_IsOverlayEnabled\0",
            )
            .ok()
            .map(|s| *s);

        if let (Some(u_fn), Some(id_fn)) = (steam_user_fn, get_steam_id_fn) {
            let user_ptr = u_fn();
            if !user_ptr.is_null() {
                status.steam_id = Some(id_fn(user_ptr).to_string());
            }
        }
        if let (Some(f_fn), Some(name_fn)) = (steam_friends_fn, get_persona_name_fn) {
            let friends_ptr = f_fn();
            if !friends_ptr.is_null() {
                let ptr = name_fn(friends_ptr);
                if !ptr.is_null() {
                    if let Ok(s) = CStr::from_ptr(ptr).to_str() {
                        status.persona_name = Some(s.to_string());
                    }
                }
            }
        }
        if let (Some(ut_fn), Some(ov_fn)) = (steam_utils_fn, is_overlay_enabled_fn) {
            let utils_ptr = ut_fn();
            if !utils_ptr.is_null() {
                status.overlay_enabled = ov_fn(utils_ptr);
            }
        }

        status.initialized = true;
        status.reason = "Steamworks initialized".to_string();

        Some(LoadedSteamApi {
            _lib: lib,
            shutdown_fn,
            run_callbacks_fn,
            steam_user_stats_fn,
            set_achievement_fn,
            get_achievement_fn,
            store_stats_fn,
        })
    }

    pub fn get_status(&self) -> SteamStatus {
        self.inner
            .lock()
            .map(|g| g.status.clone())
            .unwrap_or_else(|_| SteamStatus {
                available: false,
                initialized: false,
                reason: "Steam lock poisoned".to_string(),
                steam_id: None,
                persona_name: None,
                overlay_enabled: false,
                auto_cloud_dir: String::new(),
            })
    }

    pub fn run_callbacks(&self) {
        if let Ok(guard) = self.inner.lock() {
            if let Some(api) = guard.api.as_ref() {
                unsafe { (api.run_callbacks_fn)() };
            }
        }
    }

    pub fn unlock_achievement(&self, achievement_id: &str) -> SteamAchievementResult {
        let Ok(c_name) = CString::new(achievement_id.trim()) else {
            return SteamAchievementResult {
                ok: false,
                unlocked: false,
                error: Some("Invalid achievement ID".to_string()),
            };
        };

        let Ok(guard) = self.inner.lock() else {
            return SteamAchievementResult {
                ok: false,
                unlocked: false,
                error: Some("Steam lock poisoned".to_string()),
            };
        };

        let Some(api) = guard.api.as_ref() else {
            return SteamAchievementResult {
                ok: false,
                unlocked: false,
                error: Some(guard.status.reason.clone()),
            };
        };

        let (Some(stats_fn), Some(set_fn), Some(store_fn)) = (
            api.steam_user_stats_fn,
            api.set_achievement_fn,
            api.store_stats_fn,
        ) else {
            return SteamAchievementResult {
                ok: false,
                unlocked: false,
                error: Some("ISteamUserStats symbols unavailable".to_string()),
            };
        };

        unsafe {
            let stats_ptr = stats_fn();
            if stats_ptr.is_null() {
                return SteamAchievementResult {
                    ok: false,
                    unlocked: false,
                    error: Some("ISteamUserStats returned null".to_string()),
                };
            }
            let set_ok = set_fn(stats_ptr, c_name.as_ptr());
            let store_ok = if set_ok { store_fn(stats_ptr) } else { false };
            SteamAchievementResult {
                ok: set_ok && store_ok,
                unlocked: set_ok,
                error: if set_ok && store_ok {
                    None
                } else {
                    Some("Failed to set/store Steam achievement".to_string())
                },
            }
        }
    }

    pub fn get_achievement(&self, achievement_id: &str) -> SteamAchievementResult {
        let Ok(c_name) = CString::new(achievement_id.trim()) else {
            return SteamAchievementResult {
                ok: false,
                unlocked: false,
                error: Some("Invalid achievement ID".to_string()),
            };
        };

        let Ok(guard) = self.inner.lock() else {
            return SteamAchievementResult {
                ok: false,
                unlocked: false,
                error: Some("Steam lock poisoned".to_string()),
            };
        };

        let Some(api) = guard.api.as_ref() else {
            return SteamAchievementResult {
                ok: false,
                unlocked: false,
                error: Some(guard.status.reason.clone()),
            };
        };

        let (Some(stats_fn), Some(get_fn)) = (api.steam_user_stats_fn, api.get_achievement_fn)
        else {
            return SteamAchievementResult {
                ok: false,
                unlocked: false,
                error: Some("ISteamUserStats symbols unavailable".to_string()),
            };
        };

        unsafe {
            let stats_ptr = stats_fn();
            if stats_ptr.is_null() {
                return SteamAchievementResult {
                    ok: false,
                    unlocked: false,
                    error: Some("ISteamUserStats returned null".to_string()),
                };
            }
            let mut achieved = false;
            let ok = get_fn(stats_ptr, c_name.as_ptr(), &mut achieved);
            SteamAchievementResult {
                ok,
                unlocked: achieved,
                error: if ok {
                    None
                } else {
                    Some("Failed to query Steam achievement".to_string())
                },
            }
        }
    }

    pub fn shutdown(&self) {
        if let Ok(mut guard) = self.inner.lock() {
            if let Some(api) = guard.api.take() {
                unsafe { (api.shutdown_fn)() };
                guard.status.initialized = false;
                guard.status.reason = "Steamworks shut down".to_string();
            }
        }
    }
}

#[tauri::command]
pub fn steam_get_status(steam: State<SteamManager>) -> SteamStatus {
    steam.get_status()
}

#[tauri::command]
pub fn steam_run_callbacks(steam: State<SteamManager>) {
    steam.run_callbacks();
}

#[tauri::command]
pub fn steam_unlock_achievement(
    steam: State<SteamManager>,
    achievement_id: String,
) -> SteamAchievementResult {
    steam.unlock_achievement(&achievement_id)
}

#[tauri::command]
pub fn steam_get_achievement(
    steam: State<SteamManager>,
    achievement_id: String,
) -> SteamAchievementResult {
    steam.get_achievement(&achievement_id)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn steam_fallback_is_safe_when_dll_absent() {
        let mgr = SteamManager::init("%APPDATA%/com.aifactory.simulator/saves".to_string());
        let st = mgr.get_status();
        assert!(!st.initialized);
        let ach = mgr.unlock_achievement("FIRST_SHIP");
        assert!(!ach.ok);
        mgr.shutdown();
        mgr.shutdown(); // idempotent
    }
}
