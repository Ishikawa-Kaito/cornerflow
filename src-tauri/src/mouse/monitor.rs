use rdev::display_size;

pub fn get_primary_monitor_size() -> (i32, i32) {
    let (w, h) = display_size().unwrap_or((1920, 1080));
    (w as i32, h as i32)
}
