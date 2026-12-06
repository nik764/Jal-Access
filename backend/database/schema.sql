CREATE TABLE IF NOT EXISTS profiles (
  id CHAR(36) NOT NULL PRIMARY KEY,
  full_name VARCHAR(100) NOT NULL,
  phone VARCHAR(32) NULL UNIQUE,
  role ENUM('farmer','owner','administrator') NOT NULL,
  language ENUM('hi','en') NOT NULL DEFAULT 'hi',
  village VARCHAR(100) NULL,
  is_suspended BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS tubewells (
  id CHAR(36) NOT NULL PRIMARY KEY,
  owner_id CHAR(36) NOT NULL,
  name VARCHAR(100) NOT NULL,
  village VARCHAR(100) NOT NULL,
  address VARCHAR(300) NULL,
  joining_code VARCHAR(32) NOT NULL UNIQUE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_tubewells_owner FOREIGN KEY (owner_id) REFERENCES profiles(id),
  INDEX idx_tubewells_owner (owner_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS farmer_tubewells (
  id CHAR(36) NOT NULL PRIMARY KEY,
  farmer_id CHAR(36) NOT NULL,
  tubewell_id CHAR(36) NOT NULL,
  status ENUM('pending','connected','rejected') NOT NULL DEFAULT 'connected',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_farmer_tubewell (farmer_id, tubewell_id),
  CONSTRAINT fk_farmer_tubewells_farmer FOREIGN KEY (farmer_id) REFERENCES profiles(id),
  CONSTRAINT fk_farmer_tubewells_tubewell FOREIGN KEY (tubewell_id) REFERENCES tubewells(id),
  INDEX idx_farmer_tubewells_tubewell (tubewell_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS pricing_rules (
  id CHAR(36) NOT NULL PRIMARY KEY,
  tubewell_id CHAR(36) NOT NULL,
  pricing_type ENUM('hourly','area','fixed') NOT NULL,
  rate DECIMAL(12,2) NOT NULL,
  rate_unit VARCHAR(30) NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT chk_pricing_rate CHECK (rate >= 0),
  CONSTRAINT fk_pricing_tubewell FOREIGN KEY (tubewell_id) REFERENCES tubewells(id),
  INDEX idx_pricing_tubewell_active (tubewell_id,is_active,created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS availability_slots (
  id CHAR(36) NOT NULL PRIMARY KEY,
  tubewell_id CHAR(36) NOT NULL,
  slot_date DATE NOT NULL,
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  capacity TINYINT UNSIGNED NOT NULL DEFAULT 1,
  is_available BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT chk_availability_time CHECK (end_time > start_time),
  CONSTRAINT chk_availability_capacity CHECK (capacity = 1),
  CONSTRAINT fk_availability_tubewell FOREIGN KEY (tubewell_id) REFERENCES tubewells(id),
  INDEX idx_slots_tubewell_date (tubewell_id,slot_date,start_time)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS bookings (
  id CHAR(36) NOT NULL PRIMARY KEY,
  farmer_id CHAR(36) NOT NULL,
  tubewell_id CHAR(36) NOT NULL,
  slot_id CHAR(36) NULL,
  requested_date DATE NOT NULL,
  requested_start_time TIME NOT NULL,
  requested_end_time TIME NOT NULL,
  status ENUM('pending','confirmed','rejected','cancelled','completed') NOT NULL DEFAULT 'pending',
  estimated_amount DECIMAL(12,2) NULL,
  final_amount DECIMAL(12,2) NULL,
  rejection_reason VARCHAR(500) NULL,
  client_request_id CHAR(36) NULL,
  area_quantity DECIMAL(12,2) NULL,
  pricing_type ENUM('hourly','area','fixed') NULL,
  pricing_rate DECIMAL(12,2) NULL,
  suggested_date DATE NULL,
  suggested_start_time TIME NULL,
  suggested_end_time TIME NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT chk_booking_time CHECK (requested_end_time > requested_start_time),
  CONSTRAINT fk_bookings_farmer FOREIGN KEY (farmer_id) REFERENCES profiles(id),
  CONSTRAINT fk_bookings_tubewell FOREIGN KEY (tubewell_id) REFERENCES tubewells(id),
  CONSTRAINT fk_bookings_slot FOREIGN KEY (slot_id) REFERENCES availability_slots(id),
  UNIQUE KEY uq_booking_idempotency (farmer_id,client_request_id),
  INDEX idx_bookings_farmer (farmer_id,created_at),
  INDEX idx_bookings_tubewell (tubewell_id),
  INDEX idx_bookings_date_status (requested_date,status),
  INDEX idx_bookings_slot_status (slot_id,status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS payments (
  id CHAR(36) NOT NULL PRIMARY KEY,
  booking_id CHAR(36) NOT NULL,
  farmer_id CHAR(36) NOT NULL,
  tubewell_id CHAR(36) NOT NULL,
  amount DECIMAL(12,2) NOT NULL,
  payment_method ENUM('cash','online') NOT NULL,
  gateway_order_id VARCHAR(100) NULL UNIQUE,
  gateway_payment_id VARCHAR(100) NULL UNIQUE,
  status ENUM('pending','paid','failed','refunded') NOT NULL DEFAULT 'pending',
  pending_online_booking_id CHAR(36) GENERATED ALWAYS AS (
    CASE WHEN payment_method='online' AND status='pending' THEN booking_id ELSE NULL END
  ) STORED,
  paid_at DATETIME NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT chk_payment_amount CHECK (amount >= 0),
  CONSTRAINT fk_payments_booking FOREIGN KEY (booking_id) REFERENCES bookings(id),
  CONSTRAINT fk_payments_farmer FOREIGN KEY (farmer_id) REFERENCES profiles(id),
  CONSTRAINT fk_payments_tubewell FOREIGN KEY (tubewell_id) REFERENCES tubewells(id),
  INDEX idx_payments_booking (booking_id),
  INDEX idx_payments_farmer (farmer_id,created_at),
  INDEX idx_payments_tubewell (tubewell_id,created_at),
  UNIQUE KEY uq_pending_online_payment (pending_online_booking_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS notifications (
  id CHAR(36) NOT NULL PRIMARY KEY,
  user_id CHAR(36) NOT NULL,
  title VARCHAR(200) NOT NULL,
  message VARCHAR(1000) NOT NULL,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_notifications_user FOREIGN KEY (user_id) REFERENCES profiles(id),
  INDEX idx_notifications_user (user_id,is_read,created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS audit_logs (
  id CHAR(36) NOT NULL PRIMARY KEY,
  actor_id CHAR(36) NULL,
  action VARCHAR(100) NOT NULL,
  entity_type VARCHAR(100) NOT NULL,
  entity_id VARCHAR(100) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_audit_actor FOREIGN KEY (actor_id) REFERENCES profiles(id),
  INDEX idx_audit_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS api_rate_limits (
  user_id CHAR(36) NOT NULL,
  scope VARCHAR(40) NOT NULL,
  window_started_at DATETIME NOT NULL,
  request_count INT UNSIGNED NOT NULL DEFAULT 0,
  PRIMARY KEY (user_id,scope),
  CONSTRAINT fk_rate_limit_user FOREIGN KEY (user_id) REFERENCES profiles(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
