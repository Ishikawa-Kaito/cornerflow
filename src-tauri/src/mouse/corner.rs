use std::time::Instant;

use crate::config::models::Corner;

#[derive(Debug, Clone, PartialEq)]
pub enum CornerEvent {
    Show(Corner),
    Hide,
    None,
}

pub struct CornerDetector {
    target_corner: Corner,
    delay_ms: u64,
    monitor_width: i32,
    monitor_height: i32,
    entered_at: Option<Instant>,
    hot_zone_size: i32,
    panel_visible: bool,
}

impl CornerDetector {
    pub fn new(corner: Corner, delay_ms: u64, width: i32, height: i32) -> Self {
        Self {
            target_corner: corner,
            delay_ms,
            monitor_width: width,
            monitor_height: height,
            entered_at: None,
            hot_zone_size: 16,
            panel_visible: false,
        }
    }

    pub fn feed(&mut self, x: f64, y: f64) -> CornerEvent {
        let in_zone = self.is_in_corner_zone(x, y);
        let now = Instant::now();

        if in_zone {
            if self.panel_visible {
                return CornerEvent::None;
            }

            match self.entered_at {
                Some(entered) => {
                    if now.duration_since(entered).as_millis() as u64 >= self.delay_ms {
                        self.panel_visible = true;
                        return CornerEvent::Show(self.target_corner.clone());
                    }
                }
                None => {
                    self.entered_at = Some(now);
                }
            }

            CornerEvent::None
        } else {
            self.entered_at = None;

            if self.panel_visible {
                self.panel_visible = false;
                return CornerEvent::Hide;
            }

            CornerEvent::None
        }
    }

    pub fn is_in_corner_zone(&self, x: f64, y: f64) -> bool {
        let ix = x as i32;
        let iy = y as i32;
        let sz = self.hot_zone_size;

        match self.target_corner {
            Corner::TopLeft => ix < sz && iy < sz,
            Corner::TopRight => ix >= self.monitor_width - sz && iy < sz,
            Corner::BottomLeft => ix < sz && iy >= self.monitor_height - sz,
            Corner::BottomRight => {
                ix >= self.monitor_width - sz && iy >= self.monitor_height - sz
            }
        }
    }

    pub fn update_corner(&mut self, corner: Corner) {
        if self.target_corner != corner {
            self.target_corner = corner;
            self.entered_at = None;
            self.panel_visible = false;
        }
    }

    pub fn update_delay(&mut self, delay_ms: u64) {
        self.delay_ms = delay_ms;
    }

    pub fn set_panel_visible(&mut self, visible: bool) {
        self.panel_visible = visible;
    }
}
