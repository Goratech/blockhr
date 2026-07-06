-- phpMyAdmin SQL Dump
-- version 5.2.1
-- https://www.phpmyadmin.net/
--
-- Host: 127.0.0.1
-- Generation Time: Jul 03, 2026 at 12:25 PM
-- Server version: 10.4.32-MariaDB
-- PHP Version: 8.2.12

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database: `hr`
--

-- --------------------------------------------------------

--
-- Table structure for table `analytics_snapshots`
--

CREATE TABLE `analytics_snapshots` (
  `id` char(36) NOT NULL DEFAULT uuid(),
  `snapshot_date` date NOT NULL,
  `total_employees` int(11) DEFAULT 0,
  `active_employees` int(11) DEFAULT 0,
  `total_payroll` decimal(14,2) DEFAULT 0.00,
  `total_transactions` int(11) DEFAULT 0,
  `confirmed_transactions` int(11) DEFAULT 0,
  `total_gas_fees` decimal(12,6) DEFAULT 0.000000,
  `avg_transaction_value` decimal(12,2) DEFAULT 0.00,
  `department_breakdown` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`department_breakdown`)),
  `salary_distribution` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`salary_distribution`)),
  `payment_type_breakdown` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`payment_type_breakdown`)),
  `created_at` datetime DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Table structure for table `audit_logs`
--

CREATE TABLE `audit_logs` (
  `id` char(36) NOT NULL DEFAULT uuid(),
  `log_hash` varchar(255) NOT NULL,
  `action` varchar(100) NOT NULL,
  `actor` varchar(255) NOT NULL,
  `target_type` varchar(50) DEFAULT NULL,
  `target_id` char(36) DEFAULT NULL,
  `details` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`details`)),
  `ip_address` varchar(45) DEFAULT NULL,
  `block_number` bigint(20) DEFAULT NULL,
  `created_at` datetime DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Table structure for table `employees`
--

CREATE TABLE `employees` (
  `id` char(36) NOT NULL DEFAULT uuid(),
  `employee_id` varchar(20) NOT NULL,
  `full_name` varchar(255) NOT NULL,
  `email` varchar(255) NOT NULL,
  `department` varchar(100) NOT NULL,
  `position` varchar(150) NOT NULL,
  `salary` decimal(12,2) NOT NULL DEFAULT 0.00,
  `wallet_address` varchar(255) DEFAULT NULL,
  `blockchain_id` varchar(100) DEFAULT NULL,
  `status` varchar(20) NOT NULL DEFAULT 'active',
  `hire_date` date NOT NULL DEFAULT curdate(),
  `created_at` datetime DEFAULT current_timestamp(),
  `updated_at` datetime DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `employees`
--

INSERT INTO `employees` (`id`, `employee_id`, `full_name`, `email`, `department`, `position`, `salary`, `wallet_address`, `blockchain_id`, `status`, `hire_date`, `created_at`, `updated_at`) VALUES
('4e045964-6357-11f1-b74a-dc8b287a80db', 'EMP-001', 'Sarah Mitchell', 'sarah.mitchell@company.com', 'Engineering', 'Senior Software Engineer', 125000.00, '0x742d35Cc6634C0532925a3b844Bc454e4438f44e', 'CHAIN-0x1a2b3c', 'active', '2022-03-15', '2026-06-08 17:30:04', '2026-06-08 17:30:04'),
('4e045c8f-6357-11f1-b74a-dc8b287a80db', 'EMP-002', 'James Okonkwo', 'james.okonkwo@company.com', 'Finance', 'Financial Analyst', 95000.00, '0x89Ab4b0c6d5F13D9E2456789abcdef0123456789', 'CHAIN-0x2b3c4d', 'active', '2021-07-22', '2026-06-08 17:30:04', '2026-06-08 17:30:04'),
('4e045e02-6357-11f1-b74a-dc8b287a80db', 'EMP-003', 'Priya Sharma', 'priya.sharma@company.com', 'Human Resources', 'HR Manager', 105000.00, '0x3c4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d', 'CHAIN-0x3c4d5e', 'active', '2020-01-10', '2026-06-08 17:30:04', '2026-06-08 17:30:04'),
('4e045ee2-6357-11f1-b74a-dc8b287a80db', 'EMP-004', 'Carlos Mendez', 'carlos.mendez@company.com', 'Marketing', 'Marketing Director', 115000.00, '0x4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e', 'CHAIN-0x4d5e6f', 'active', '2019-11-05', '2026-06-08 17:30:04', '2026-06-08 17:30:04'),
('4e045fd6-6357-11f1-b74a-dc8b287a80db', 'EMP-005', 'Aisha Johnson', 'aisha.johnson@company.com', 'Engineering', 'DevOps Engineer', 110000.00, '0x5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e4f', 'CHAIN-0x5e6f7a', 'active', '2023-02-28', '2026-06-08 17:30:04', '2026-06-08 17:30:04'),
('4e0460bc-6357-11f1-b74a-dc8b287a80db', 'EMP-006', 'David Chen', 'david.chen@company.com', 'Product', 'Product Manager', 130000.00, '0x6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e4f5a', 'CHAIN-0x6f7a8b', 'on_leave', '2021-09-14', '2026-06-08 17:30:04', '2026-06-08 17:30:04');

-- --------------------------------------------------------

--
-- Table structure for table `hr_records`
--

CREATE TABLE `hr_records` (
  `id` char(36) NOT NULL DEFAULT uuid(),
  `record_hash` varchar(255) NOT NULL,
  `employee_id` char(36) DEFAULT NULL,
  `record_type` varchar(50) NOT NULL,
  `title` varchar(255) NOT NULL,
  `description` text DEFAULT NULL,
  `document_url` varchar(500) DEFAULT NULL,
  `issuer` varchar(255) NOT NULL,
  `is_verified` tinyint(1) DEFAULT 0,
  `block_number` bigint(20) DEFAULT NULL,
  `blockchain_timestamp` datetime DEFAULT NULL,
  `metadata` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`metadata`)),
  `created_at` datetime DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Table structure for table `payroll_transactions`
--

CREATE TABLE `payroll_transactions` (
  `id` char(36) NOT NULL DEFAULT uuid(),
  `transaction_hash` varchar(255) NOT NULL,
  `employee_id` char(36) DEFAULT NULL,
  `amount` decimal(12,2) NOT NULL,
  `currency` varchar(10) NOT NULL DEFAULT 'NGN',
  `payment_type` varchar(50) NOT NULL DEFAULT 'salary',
  `status` varchar(20) NOT NULL DEFAULT 'pending',
  `block_number` bigint(20) DEFAULT NULL,
  `blockchain_timestamp` datetime DEFAULT NULL,
  `from_address` varchar(255) DEFAULT NULL,
  `to_address` varchar(255) DEFAULT NULL,
  `gas_fee` decimal(10,6) DEFAULT 0.000000,
  `pay_period_start` date DEFAULT NULL,
  `pay_period_end` date DEFAULT NULL,
  `metadata` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`metadata`)),
  `created_at` datetime DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Table structure for table `smart_contracts`
--

CREATE TABLE `smart_contracts` (
  `id` char(36) NOT NULL DEFAULT uuid(),
  `contract_address` varchar(255) NOT NULL,
  `contract_name` varchar(150) NOT NULL,
  `contract_type` varchar(50) NOT NULL,
  `abi` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`abi`)),
  `status` varchar(20) NOT NULL DEFAULT 'active',
  `deployed_at` datetime DEFAULT NULL,
  `expires_at` datetime DEFAULT NULL,
  `parameters` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`parameters`)),
  `created_at` datetime DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `smart_contracts`
--

INSERT INTO `smart_contracts` (`id`, `contract_address`, `contract_name`, `contract_type`, `abi`, `status`, `deployed_at`, `expires_at`, `parameters`, `created_at`) VALUES
('4e06f7e1-6357-11f1-b74a-dc8b287a80db', '0xPayroll001aabbccdd', 'AutoPayroll v2.1', 'payroll_automation', NULL, 'active', '2026-03-10 17:30:04', NULL, '{\"frequency\": \"monthly\", \"currency\": \"NGN\", \"gas_limit\": 21000}', '2026-06-08 17:30:04'),
('4e06faa7-6357-11f1-b74a-dc8b287a80db', '0xRecord002eeffgghh', 'HRRecordKeeper v1.5', 'record_management', NULL, 'active', '2026-04-09 17:30:04', NULL, '{\"encryption\": \"AES-256\", \"ipfs_enabled\": true}', '2026-06-08 17:30:04'),
('4e06fbf1-6357-11f1-b74a-dc8b287a80db', '0xAudit003iijjkkll', 'AuditTrail v3.0', 'audit_compliance', NULL, 'active', '2026-05-09 17:30:04', NULL, '{\"immutable\": true, \"retention_years\": 7}', '2026-06-08 17:30:04');

--
-- Indexes for dumped tables
--

--
-- Indexes for table `analytics_snapshots`
--
ALTER TABLE `analytics_snapshots`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `unique_snapshot_date` (`snapshot_date`);

--
-- Indexes for table `audit_logs`
--
ALTER TABLE `audit_logs`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `log_hash` (`log_hash`),
  ADD KEY `idx_audit_action` (`action`),
  ADD KEY `idx_audit_created` (`created_at`);

--
-- Indexes for table `employees`
--
ALTER TABLE `employees`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `employee_id` (`employee_id`),
  ADD UNIQUE KEY `email` (`email`),
  ADD KEY `idx_employees_status` (`status`),
  ADD KEY `idx_employees_department` (`department`);

--
-- Indexes for table `hr_records`
--
ALTER TABLE `hr_records`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `record_hash` (`record_hash`),
  ADD KEY `idx_hr_records_type` (`record_type`),
  ADD KEY `idx_hr_records_employee` (`employee_id`);

--
-- Indexes for table `payroll_transactions`
--
ALTER TABLE `payroll_transactions`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `transaction_hash` (`transaction_hash`),
  ADD KEY `idx_payroll_status` (`status`),
  ADD KEY `idx_payroll_employee` (`employee_id`),
  ADD KEY `idx_payroll_created` (`created_at`);

--
-- Indexes for table `smart_contracts`
--
ALTER TABLE `smart_contracts`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `contract_address` (`contract_address`);

--
-- Constraints for dumped tables
--

--
-- Constraints for table `hr_records`
--
ALTER TABLE `hr_records`
  ADD CONSTRAINT `hr_records_ibfk_1` FOREIGN KEY (`employee_id`) REFERENCES `employees` (`id`);

--
-- Constraints for table `payroll_transactions`
--
ALTER TABLE `payroll_transactions`
  ADD CONSTRAINT `payroll_transactions_ibfk_1` FOREIGN KEY (`employee_id`) REFERENCES `employees` (`id`);
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
