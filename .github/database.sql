-- --------------------------------------------------------
-- Host:                         runeworkz.com
-- Server version:               8.0.46-0ubuntu0.24.04.2 - (Ubuntu)
-- Server OS:                    Linux
-- HeidiSQL Version:             12.4.0.6659
-- --------------------------------------------------------

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET NAMES utf8 */;
/*!50503 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

-- Dumping structure for table magicrunez_mcsa_events.attendance_register
CREATE TABLE IF NOT EXISTS `attendance_register` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `event_id` bigint unsigned NOT NULL,
  `file_code` varchar(100) NOT NULL,
  `generated_by_user_id` bigint unsigned NOT NULL,
  `generated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_attendance_register_event` (`event_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Dumping data for table magicrunez_mcsa_events.attendance_register: ~0 rows (approximately)

-- Dumping structure for table magicrunez_mcsa_events.audit_log
CREATE TABLE IF NOT EXISTS `audit_log` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `club_id` bigint unsigned NOT NULL,
  `entity_type` varchar(100) NOT NULL,
  `entity_id` bigint unsigned NOT NULL,
  `action` varchar(100) NOT NULL,
  `user_id` bigint unsigned DEFAULT NULL,
  `details` json DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_audit_log_club` (`club_id`),
  KEY `idx_audit_log_entity` (`entity_type`,`entity_id`),
  KEY `idx_audit_log_created` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Dumping data for table magicrunez_mcsa_events.audit_log: ~0 rows (approximately)

-- Dumping structure for table magicrunez_mcsa_events.club
CREATE TABLE IF NOT EXISTS `club` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `code` varchar(100) NOT NULL,
  `name` varchar(255) NOT NULL,
  `description` text,
  `email` varchar(255) DEFAULT NULL,
  `phone` varchar(100) DEFAULT NULL,
  `website` varchar(500) DEFAULT NULL,
  `logo_image_code` varchar(100) DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_club_code` (`code`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Dumping data for table magicrunez_mcsa_events.club: ~0 rows (approximately)
INSERT INTO `club` (`id`, `code`, `name`, `description`, `email`, `phone`, `website`, `logo_image_code`, `created_at`, `updated_at`) VALUES
	(1, '123456', 'MCSA JHB', 'Mountain club - Johannesburg', NULL, NULL, NULL, NULL, '2026-06-21 19:08:58', NULL);

-- Dumping structure for table magicrunez_mcsa_events.club_user
CREATE TABLE IF NOT EXISTS `club_user` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `club_id` bigint unsigned NOT NULL,
  `user_id` bigint unsigned NOT NULL,
  `role` varchar(50) NOT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_club_user` (`club_id`,`user_id`),
  KEY `idx_club_user_club` (`club_id`),
  KEY `idx_club_user_user` (`user_id`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Dumping data for table magicrunez_mcsa_events.club_user: ~0 rows (approximately)
INSERT INTO `club_user` (`id`, `club_id`, `user_id`, `role`, `created_at`) VALUES
	(1, 1, 52, 'Member', '2026-06-21 19:10:28');

-- Dumping structure for table magicrunez_mcsa_events.event
CREATE TABLE IF NOT EXISTS `event` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `club_id` bigint unsigned NOT NULL,
  `location_id` bigint unsigned DEFAULT NULL,
  `status` varchar(50) NOT NULL,
  `visibility` varchar(50) NOT NULL,
  `title` varchar(255) NOT NULL,
  `summary` text,
  `description` longtext,
  `meeting_instructions` longtext,
  `whatsapp_link` varchar(1000) DEFAULT NULL,
  `google_photos_link` varchar(1000) DEFAULT NULL,
  `start_at` datetime NOT NULL,
  `end_at` datetime DEFAULT NULL,
  `registration_close_at` datetime DEFAULT NULL,
  `capacity` int DEFAULT NULL,
  `member_fee` decimal(12,2) NOT NULL DEFAULT '0.00',
  `guest_fee` decimal(12,2) NOT NULL DEFAULT '0.00',
  `currency_code` varchar(10) NOT NULL DEFAULT 'ZAR',
  `created_by_user_id` bigint unsigned NOT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `published_at` datetime DEFAULT NULL,
  `completed_at` datetime DEFAULT NULL,
  `cancelled_at` datetime DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_event_club` (`club_id`),
  KEY `idx_event_location` (`location_id`),
  KEY `idx_event_status` (`status`),
  KEY `idx_event_visibility` (`visibility`),
  KEY `idx_event_start` (`start_at`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Dumping data for table magicrunez_mcsa_events.event: ~1 rows (approximately)
INSERT INTO `event` (`id`, `club_id`, `location_id`, `status`, `visibility`, `title`, `summary`, `description`, `meeting_instructions`, `whatsapp_link`, `google_photos_link`, `start_at`, `end_at`, `registration_close_at`, `capacity`, `member_fee`, `guest_fee`, `currency_code`, `created_by_user_id`, `created_at`, `updated_at`, `published_at`, `completed_at`, `cancelled_at`) VALUES
	(1, 1, 1, 'Published', 'Public', 'Cederbergkloof Exploration', 'Explore some less travelled parts of the cederbergklook and Tonquani', NULL, NULL, NULL, NULL, '2026-08-22 08:00:00', NULL, NULL, NULL, 0.00, 150.00, 'ZAR', 52, '2026-06-21 19:18:02', '2026-06-21 19:26:14', NULL, NULL, NULL);

-- Dumping structure for table magicrunez_mcsa_events.event_image
CREATE TABLE IF NOT EXISTS `event_image` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `event_id` bigint unsigned NOT NULL,
  `image_code` varchar(100) NOT NULL,
  `display_order` int NOT NULL DEFAULT '0',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_event_image_event` (`event_id`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Dumping data for table magicrunez_mcsa_events.event_image: ~1 rows (approximately)
INSERT INTO `event_image` (`id`, `event_id`, `image_code`, `display_order`, `created_at`) VALUES
	(1, 1, '990Muj5RuuHp', 0, '2026-06-21 19:18:42');

-- Dumping structure for table magicrunez_mcsa_events.event_indemnity
CREATE TABLE IF NOT EXISTS `event_indemnity` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `event_id` bigint unsigned NOT NULL,
  `indemnity_id` bigint unsigned NOT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_event_indemnity` (`event_id`,`indemnity_id`),
  KEY `idx_event_indemnity_event` (`event_id`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Dumping data for table magicrunez_mcsa_events.event_indemnity: ~1 rows (approximately)
INSERT INTO `event_indemnity` (`id`, `event_id`, `indemnity_id`, `created_at`) VALUES
	(1, 1, 1, '2026-06-21 19:21:31');

-- Dumping structure for table magicrunez_mcsa_events.event_rating
CREATE TABLE IF NOT EXISTS `event_rating` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `event_id` bigint unsigned NOT NULL,
  `registration_id` bigint unsigned NOT NULL,
  `event_rating` int NOT NULL,
  `leader_rating` int NOT NULL,
  `location_rating` int NOT NULL,
  `comments` longtext,
  `submitted_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_event_rating_registration` (`registration_id`),
  KEY `idx_event_rating_event` (`event_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Dumping data for table magicrunez_mcsa_events.event_rating: ~0 rows (approximately)

-- Dumping structure for table magicrunez_mcsa_events.event_user
CREATE TABLE IF NOT EXISTS `event_user` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `event_id` bigint unsigned NOT NULL,
  `user_id` bigint unsigned NOT NULL,
  `role` varchar(50) NOT NULL DEFAULT '',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_event_leader` (`event_id`,`user_id`),
  KEY `idx_event_leader_event` (`event_id`),
  KEY `idx_event_leader_user` (`user_id`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Dumping data for table magicrunez_mcsa_events.event_user: ~1 rows (approximately)
INSERT INTO `event_user` (`id`, `event_id`, `user_id`, `role`, `created_at`) VALUES
	(1, 1, 52, 'Leader', '2026-06-21 19:24:21');

-- Dumping structure for table magicrunez_mcsa_events.indemnity
CREATE TABLE IF NOT EXISTS `indemnity` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `club_id` bigint unsigned NOT NULL,
  `name` varchar(255) NOT NULL,
  `description` text,
  `file_code` varchar(100) NOT NULL,
  `version` varchar(50) DEFAULT NULL,
  `active` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_indemnity_club` (`club_id`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Dumping data for table magicrunez_mcsa_events.indemnity: ~1 rows (approximately)
INSERT INTO `indemnity` (`id`, `club_id`, `name`, `description`, `file_code`, `version`, `active`, `created_at`, `updated_at`) VALUES
	(1, 1, 'Indemnity', 'TEST', '123456', NULL, 1, '2026-06-21 19:19:57', '2026-06-21 19:19:57');

-- Dumping structure for table magicrunez_mcsa_events.location
CREATE TABLE IF NOT EXISTS `location` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `club_id` bigint unsigned NOT NULL,
  `name` varchar(255) NOT NULL,
  `description` text,
  `directions` text,
  `latitude` decimal(10,7) DEFAULT NULL,
  `longitude` decimal(10,7) DEFAULT NULL,
  `parking_type` varchar(50) NOT NULL,
  `parking_notes` text,
  `vehicle_required` tinyint(1) NOT NULL DEFAULT '0',
  `active` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_location_club` (`club_id`),
  KEY `idx_location_name` (`name`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Dumping data for table magicrunez_mcsa_events.location: ~1 rows (approximately)
INSERT INTO `location` (`id`, `club_id`, `name`, `description`, `directions`, `latitude`, `longitude`, `parking_type`, `parking_notes`, `vehicle_required`, `active`, `created_at`, `updated_at`) VALUES
	(1, 1, 'Cederbergkloof', NULL, NULL, NULL, NULL, 'Paid', NULL, 0, 1, '2026-06-21 19:20:37', '2026-06-21 19:20:37');

-- Dumping structure for table magicrunez_mcsa_events.location_image
CREATE TABLE IF NOT EXISTS `location_image` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `location_id` bigint unsigned NOT NULL,
  `image_code` varchar(100) NOT NULL,
  `display_order` int NOT NULL DEFAULT '0',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_location_image_location` (`location_id`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Dumping data for table magicrunez_mcsa_events.location_image: ~1 rows (approximately)
INSERT INTO `location_image` (`id`, `location_id`, `image_code`, `display_order`, `created_at`) VALUES
	(1, 1, '990Muj5RuuHp', 0, '2026-06-21 19:21:06');

-- Dumping structure for table magicrunez_mcsa_events.location_indemnity
CREATE TABLE IF NOT EXISTS `location_indemnity` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `location_id` bigint unsigned NOT NULL,
  `indemnity_id` bigint unsigned NOT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_location_indemnity` (`location_id`,`indemnity_id`),
  KEY `idx_location_indemnity_location` (`location_id`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Dumping data for table magicrunez_mcsa_events.location_indemnity: ~1 rows (approximately)
INSERT INTO `location_indemnity` (`id`, `location_id`, `indemnity_id`, `created_at`) VALUES
	(1, 1, 1, '2026-06-21 19:21:19');

-- Dumping structure for table magicrunez_mcsa_events.registration
CREATE TABLE IF NOT EXISTS `registration` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `club_id` bigint unsigned NOT NULL,
  `event_id` bigint unsigned NOT NULL,
  `user_id` bigint unsigned DEFAULT NULL,
  `status` varchar(50) NOT NULL,
  `booking_reference` varchar(100) NOT NULL,
  `booking_name` varchar(255) NOT NULL,
  `booking_email` varchar(255) NOT NULL,
  `booking_mobile` varchar(100) NOT NULL,
  `attendee_count` int NOT NULL,
  `member_count` int NOT NULL DEFAULT '0',
  `guest_count` int NOT NULL DEFAULT '0',
  `total_amount` decimal(12,2) NOT NULL,
  `currency_code` varchar(10) NOT NULL,
  `payment_reference` varchar(255) DEFAULT NULL,
  `payment_id` varchar(255) DEFAULT NULL,
  `payment_status` varchar(50) DEFAULT NULL,
  `vehicle_registration` varchar(50) DEFAULT NULL,
  `vehicle_description` varchar(255) DEFAULT NULL,
  `waitlist_position` int DEFAULT NULL,
  `registered_at` datetime NOT NULL,
  `confirmed_at` datetime DEFAULT NULL,
  `cancelled_at` datetime DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_registration_reference` (`booking_reference`),
  KEY `idx_registration_club` (`club_id`),
  KEY `idx_registration_event` (`event_id`),
  KEY `idx_registration_user` (`user_id`),
  KEY `idx_registration_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Dumping data for table magicrunez_mcsa_events.registration: ~0 rows (approximately)

-- Dumping structure for table magicrunez_mcsa_events.registration_attendee
CREATE TABLE IF NOT EXISTS `registration_attendee` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `registration_id` bigint unsigned NOT NULL,
  `first_name` varchar(255) NOT NULL,
  `surname` varchar(255) NOT NULL,
  `email` varchar(255) NOT NULL,
  `mobile` varchar(100) NOT NULL,
  `membership_number` varchar(100) DEFAULT NULL,
  `is_minor` tinyint(1) NOT NULL DEFAULT '0',
  `attendee_type` varchar(20) NOT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_registration_attendee_registration` (`registration_id`),
  KEY `idx_registration_attendee_email` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Dumping data for table magicrunez_mcsa_events.registration_attendee: ~0 rows (approximately)

-- Dumping structure for table magicrunez_mcsa_events.registration_indemnity
CREATE TABLE IF NOT EXISTS `registration_indemnity` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `registration_id` bigint unsigned NOT NULL,
  `indemnity_id` bigint unsigned NOT NULL,
  `accepted_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_registration_indemnity` (`registration_id`,`indemnity_id`),
  KEY `idx_registration_indemnity_registration` (`registration_id`),
  KEY `idx_registration_indemnity_indemnity` (`indemnity_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Dumping data for table magicrunez_mcsa_events.registration_indemnity: ~0 rows (approximately)

/*!40103 SET TIME_ZONE=IFNULL(@OLD_TIME_ZONE, 'system') */;
/*!40101 SET SQL_MODE=IFNULL(@OLD_SQL_MODE, '') */;
/*!40014 SET FOREIGN_KEY_CHECKS=IFNULL(@OLD_FOREIGN_KEY_CHECKS, 1) */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40111 SET SQL_NOTES=IFNULL(@OLD_SQL_NOTES, 1) */;
