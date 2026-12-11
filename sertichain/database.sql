-- Skema Database Off-chain SertiChain (Laragon / HeidiSQL)
CREATE DATABASE IF NOT EXISTS `sertichain_db`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `sertichain_db`;

CREATE TABLE IF NOT EXISTS `issuers` (
  `id` VARCHAR(32) NOT NULL PRIMARY KEY,
  `name` VARCHAR(150) NOT NULL,
  `public_key_jwk` TEXT NOT NULL,
  `private_key_jwk` TEXT NOT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `certificates` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `cert_id` VARCHAR(64) NOT NULL UNIQUE,
  `issuer_id` VARCHAR(32) NOT NULL,
  `issuer_name` VARCHAR(150) NOT NULL,
  `nama` VARCHAR(150) NOT NULL,
  `kegiatan` VARCHAR(200) NOT NULL,
  `peringkat` VARCHAR(100) NOT NULL,
  `tanggal` VARCHAR(20) NOT NULL,
  `file_name` VARCHAR(255) NOT NULL,
  `file_path` VARCHAR(255) NOT NULL,
  `file_hash` CHAR(64) NOT NULL,
  `block_index` INT NOT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX `idx_issuer` (`issuer_id`),
  INDEX `idx_file_hash` (`file_hash`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
