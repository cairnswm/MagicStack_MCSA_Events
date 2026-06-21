```sql
CREATE TABLE club (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    code VARCHAR(100) NOT NULL,
    name VARCHAR(255) NOT NULL,
    description TEXT NULL,
    email VARCHAR(255) NULL,
    phone VARCHAR(100) NULL,
    website VARCHAR(500) NULL,
    logo_image_code VARCHAR(100) NULL,
    created_at DATETIME NOT NULL,
    updated_at DATETIME NOT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uk_club_code (code)
);

CREATE TABLE club_user (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    club_id BIGINT UNSIGNED NOT NULL,
    user_id BIGINT UNSIGNED NOT NULL,
    role VARCHAR(50) NOT NULL,
    created_at DATETIME NOT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uk_club_user (club_id, user_id),
    KEY idx_club_user_club (club_id),
    KEY idx_club_user_user (user_id)
);

CREATE TABLE location (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    club_id BIGINT UNSIGNED NOT NULL,
    name VARCHAR(255) NOT NULL,
    description TEXT NULL,
    directions TEXT NULL,
    latitude DECIMAL(10,7) NULL,
    longitude DECIMAL(10,7) NULL,
    parking_type VARCHAR(50) NOT NULL,
    parking_notes TEXT NULL,
    vehicle_required TINYINT(1) NOT NULL DEFAULT 0,
    active TINYINT(1) NOT NULL DEFAULT 1,
    created_at DATETIME NOT NULL,
    updated_at DATETIME NOT NULL,
    PRIMARY KEY (id),
    KEY idx_location_club (club_id),
    KEY idx_location_name (name)
);

CREATE TABLE location_image (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    location_id BIGINT UNSIGNED NOT NULL,
    image_code VARCHAR(100) NOT NULL,
    display_order INT NOT NULL DEFAULT 0,
    created_at DATETIME NOT NULL,
    PRIMARY KEY (id),
    KEY idx_location_image_location (location_id)
);

CREATE TABLE indemnity (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    club_id BIGINT UNSIGNED NOT NULL,
    name VARCHAR(255) NOT NULL,
    description TEXT NULL,
    file_code VARCHAR(100) NOT NULL,
    version VARCHAR(50) NULL,
    active TINYINT(1) NOT NULL DEFAULT 1,
    created_at DATETIME NOT NULL,
    updated_at DATETIME NOT NULL,
    PRIMARY KEY (id),
    KEY idx_indemnity_club (club_id)
);

CREATE TABLE location_indemnity (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    location_id BIGINT UNSIGNED NOT NULL,
    indemnity_id BIGINT UNSIGNED NOT NULL,
    created_at DATETIME NOT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uk_location_indemnity (location_id, indemnity_id),
    KEY idx_location_indemnity_location (location_id)
);

CREATE TABLE event (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    club_id BIGINT UNSIGNED NOT NULL,
    location_id BIGINT UNSIGNED NULL,
    status VARCHAR(50) NOT NULL,
    visibility VARCHAR(50) NOT NULL,
    title VARCHAR(255) NOT NULL,
    summary TEXT NULL,
    description LONGTEXT NULL,
    meeting_instructions LONGTEXT NULL,
    whatsapp_link VARCHAR(1000) NULL,
    google_photos_link VARCHAR(1000) NULL,
    start_at DATETIME NOT NULL,
    end_at DATETIME NULL,
    registration_close_at DATETIME NULL,
    capacity INT NULL,
    member_fee DECIMAL(12,2) NOT NULL DEFAULT 0,
    guest_fee DECIMAL(12,2) NOT NULL DEFAULT 0,
    currency_code VARCHAR(10) NOT NULL DEFAULT 'ZAR',
    created_by_user_id BIGINT UNSIGNED NOT NULL,
    created_at DATETIME NOT NULL,
    updated_at DATETIME NOT NULL,
    published_at DATETIME NULL,
    completed_at DATETIME NULL,
    cancelled_at DATETIME NULL,
    PRIMARY KEY (id),
    KEY idx_event_club (club_id),
    KEY idx_event_location (location_id),
    KEY idx_event_status (status),
    KEY idx_event_visibility (visibility),
    KEY idx_event_start (start_at)
);

CREATE TABLE event_image (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    event_id BIGINT UNSIGNED NOT NULL,
    image_code VARCHAR(100) NOT NULL,
    display_order INT NOT NULL DEFAULT 0,
    created_at DATETIME NOT NULL,
    PRIMARY KEY (id),
    KEY idx_event_image_event (event_id)
);

CREATE TABLE event_leader (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    event_id BIGINT UNSIGNED NOT NULL,
    user_id BIGINT UNSIGNED NOT NULL,
    created_at DATETIME NOT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uk_event_leader (event_id, user_id),
    KEY idx_event_leader_event (event_id),
    KEY idx_event_leader_user (user_id)
);

CREATE TABLE event_indemnity (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    event_id BIGINT UNSIGNED NOT NULL,
    indemnity_id BIGINT UNSIGNED NOT NULL,
    created_at DATETIME NOT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uk_event_indemnity (event_id, indemnity_id),
    KEY idx_event_indemnity_event (event_id)
);

CREATE TABLE registration (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    club_id BIGINT UNSIGNED NOT NULL,
    event_id BIGINT UNSIGNED NOT NULL,
    user_id BIGINT UNSIGNED NULL,
    status VARCHAR(50) NOT NULL,
    booking_reference VARCHAR(100) NOT NULL,
    booking_name VARCHAR(255) NOT NULL,
    booking_email VARCHAR(255) NOT NULL,
    booking_mobile VARCHAR(100) NOT NULL,
    attendee_count INT NOT NULL,
    member_count INT NOT NULL DEFAULT 0,
    guest_count INT NOT NULL DEFAULT 0,
    total_amount DECIMAL(12,2) NOT NULL,
    currency_code VARCHAR(10) NOT NULL,
    payment_reference VARCHAR(255) NULL,
    payment_id VARCHAR(255) NULL,
    payment_status VARCHAR(50) NULL,
    vehicle_registration VARCHAR(50) NULL,
    vehicle_description VARCHAR(255) NULL,
    waitlist_position INT NULL,
    registered_at DATETIME NOT NULL,
    confirmed_at DATETIME NULL,
    cancelled_at DATETIME NULL,
    created_at DATETIME NOT NULL,
    updated_at DATETIME NOT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uk_registration_reference (booking_reference),
    KEY idx_registration_club (club_id),
    KEY idx_registration_event (event_id),
    KEY idx_registration_user (user_id),
    KEY idx_registration_status (status)
);

CREATE TABLE registration_attendee (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    registration_id BIGINT UNSIGNED NOT NULL,
    first_name VARCHAR(255) NOT NULL,
    surname VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL,
    mobile VARCHAR(100) NOT NULL,
    membership_number VARCHAR(100) NULL,
    is_minor TINYINT(1) NOT NULL DEFAULT 0,
    attendee_type VARCHAR(20) NOT NULL,
    created_at DATETIME NOT NULL,
    PRIMARY KEY (id),
    KEY idx_registration_attendee_registration (registration_id),
    KEY idx_registration_attendee_email (email)
);

CREATE TABLE registration_indemnity (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    registration_id BIGINT UNSIGNED NOT NULL,
    indemnity_id BIGINT UNSIGNED NOT NULL,
    accepted_at DATETIME NOT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uk_registration_indemnity (registration_id, indemnity_id),
    KEY idx_registration_indemnity_registration (registration_id),
    KEY idx_registration_indemnity_indemnity (indemnity_id)
);

CREATE TABLE event_rating (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    event_id BIGINT UNSIGNED NOT NULL,
    registration_id BIGINT UNSIGNED NOT NULL,
    event_rating INT NOT NULL,
    leader_rating INT NOT NULL,
    location_rating INT NOT NULL,
    comments LONGTEXT NULL,
    submitted_at DATETIME NOT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uk_event_rating_registration (registration_id),
    KEY idx_event_rating_event (event_id)
);

CREATE TABLE attendance_register (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    event_id BIGINT UNSIGNED NOT NULL,
    file_code VARCHAR(100) NOT NULL,
    generated_by_user_id BIGINT UNSIGNED NOT NULL,
    generated_at DATETIME NOT NULL,
    PRIMARY KEY (id),
    KEY idx_attendance_register_event (event_id)
);

CREATE TABLE audit_log (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    club_id BIGINT UNSIGNED NOT NULL,
    entity_type VARCHAR(100) NOT NULL,
    entity_id BIGINT UNSIGNED NOT NULL,
    action VARCHAR(100) NOT NULL,
    user_id BIGINT UNSIGNED NULL,
    details JSON NULL,
    created_at DATETIME NOT NULL,
    PRIMARY KEY (id),
    KEY idx_audit_log_club (club_id),
    KEY idx_audit_log_entity (entity_type, entity_id),
    KEY idx_audit_log_created (created_at)
);
```
