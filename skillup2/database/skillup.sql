-- MySQL dump 10.13  Distrib 5.7.39, for Win64 (x86_64)
--
-- Host: 127.0.0.1    Database: skillup
-- ------------------------------------------------------
-- Server version	5.7.39

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Table structure for table `activity_days`
--

DROP TABLE IF EXISTS `activity_days`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `activity_days` (
  `id` char(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `user_id` char(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `day` date NOT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `activity_days_user_id_day_key` (`user_id`,`day`),
  CONSTRAINT `activity_days_user_id_foreign` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `activity_days`
--

LOCK TABLES `activity_days` WRITE;
/*!40000 ALTER TABLE `activity_days` DISABLE KEYS */;
INSERT INTO `activity_days` VALUES ('01a17ecd-a463-7b61-ab45-26f23881efd3','01a17ecd-7c01-7f8f-be6e-16d40964911e','2026-10-27','2026-10-27 19:19:28.611'),('01a17ecd-b973-7493-947d-85283d997847','01a17ecd-7c01-7f8f-be6e-16d40964911e','2026-10-26','2026-10-27 19:19:34.003'),('01a17ecd-b9d7-7634-b918-3a26085160ad','01a17ecd-7c01-7f8f-be6e-16d40964911e','2026-10-25','2026-10-27 19:19:34.103'),('01a17ecd-ba4f-7c26-a8a4-7ad5eb2633b1','01a17ecd-8583-7b3a-b9eb-e484594900c9','2026-10-26','2026-10-27 19:19:34.223'),('01a17ecd-ba6d-7dc5-895c-1f8c46288505','01a17ecd-8583-7b3a-b9eb-e484594900c9','2026-10-25','2026-10-27 19:19:34.253'),('01a17ecd-ba91-7f78-a57d-acdf5574b3cb','01a17ecd-8583-7b3a-b9eb-e484594900c9','2026-10-24','2026-10-27 19:19:34.289'),('01a17ecd-bab0-7a73-9b50-8538696a4713','01a17ecd-8583-7b3a-b9eb-e484594900c9','2026-10-23','2026-10-27 19:19:34.320'),('01a17ecd-bad4-7bce-a1a1-7709e638713e','01a17ecd-8583-7b3a-b9eb-e484594900c9','2026-10-22','2026-10-27 19:19:34.356'),('01a17ecd-bc17-705e-b32c-de87df51aaab','01a17ecd-85a0-75a8-8920-670ee2d157c8','2026-10-26','2026-10-27 19:19:34.679'),('01a17ecd-bc9c-77d2-be6f-81c98425a51a','01a17ecd-85c5-712b-a049-52f2a41391e7','2026-10-26','2026-10-27 19:19:34.812'),('01a17ecd-bcc0-739f-bd2b-6da634e24726','01a17ecd-85c5-712b-a049-52f2a41391e7','2026-10-25','2026-10-27 19:19:34.848'),('01a17ecd-bcdf-71b7-9e67-0e4bea3c4a7b','01a17ecd-85c5-712b-a049-52f2a41391e7','2026-10-24','2026-10-27 19:19:34.879'),('01a17ecd-bda7-71ad-876a-2766672c7302','01a17ecd-8608-7b04-a206-79170aedfcc0','2026-10-26','2026-10-27 19:19:35.079'),('01a17ecd-bdca-7da5-97c8-dcdffddbb903','01a17ecd-8608-7b04-a206-79170aedfcc0','2026-10-25','2026-10-27 19:19:35.114'),('01a17ecd-bde9-7a98-b7a9-b2927bd5152d','01a17ecd-8608-7b04-a206-79170aedfcc0','2026-10-24','2026-10-27 19:19:35.145'),('01a17ecd-be0d-7cf5-ae98-06f660717390','01a17ecd-8608-7b04-a206-79170aedfcc0','2026-10-23','2026-10-27 19:19:35.181'),('01a17ecd-be2c-7bd4-89d3-0458bd9c19e3','01a17ecd-8608-7b04-a206-79170aedfcc0','2026-10-22','2026-10-27 19:19:35.212'),('01a17ecd-be50-7ea2-bf16-7e1d1c45fcd1','01a17ecd-8608-7b04-a206-79170aedfcc0','2026-10-21','2026-10-27 19:19:35.248'),('01a17ecd-be6f-7b0d-9aae-e4a9422ff104','01a17ecd-8608-7b04-a206-79170aedfcc0','2026-10-20','2026-10-27 19:19:35.279'),('01a17ecd-be92-78b4-9664-8cb81b688e21','01a17ecd-8608-7b04-a206-79170aedfcc0','2026-10-19','2026-10-27 19:19:35.314'),('01a17ecd-bfbc-7095-8716-4faa3a8bcbaf','01a17ecd-8626-763c-9a43-80d46ed4555c','2026-10-26','2026-10-27 19:19:35.612'),('01a17ecd-c001-77ee-9615-6999621a1ebe','01a17ecd-8626-763c-9a43-80d46ed4555c','2026-10-25','2026-10-27 19:19:35.681'),('01a17ecd-c043-73a1-8c8b-8e62a70f58d7','01a17ecd-8626-763c-9a43-80d46ed4555c','2026-10-24','2026-10-27 19:19:35.747'),('01a17ecd-c086-7104-b050-4a0dd263ecc1','01a17ecd-8626-763c-9a43-80d46ed4555c','2026-10-23','2026-10-27 19:19:35.814'),('01a17ecd-c181-76c4-9b0e-78c8f9ba8dda','01a17ecd-8660-7c11-a02e-b3a1524d338a','2026-10-26','2026-10-27 19:19:36.065'),('01a17ecd-c1d3-73ad-99c8-8ca5429d55da','01a17ecd-8660-7c11-a02e-b3a1524d338a','2026-10-25','2026-10-27 19:19:36.147'),('01a17ed3-0f5f-7f6b-92fd-e1a7dceac3b8','01a17ecd-7b5b-71be-a97b-9d1c8278e25f','2026-10-27','2026-10-27 19:25:23.679'),('01a17ed3-a0c1-714e-be24-4b9008e1c7c7','01a17ecd-7af7-77f0-82d8-cde3cdabeefd','2026-10-27','2026-10-27 19:26:00.897'),('01a191c3-b539-717a-adcb-440558992338','01a17ecd-7af7-77f0-82d8-cde3cdabeefd','2026-10-31','2026-10-31 11:41:24.665'),('01a197fb-c73f-72a1-8cb8-1ebfdf5ff658','01a17ecd-7c01-7f8f-be6e-16d40964911e','2026-11-01','2026-11-01 16:40:22.591'),('01a19d27-9f7f-7c8a-9e25-ead481ab62a4','01a17ecd-7c01-7f8f-be6e-16d40964911e','2026-11-02','2026-11-02 16:46:22.079'),('01a1a707-3538-716c-8728-ccabcf79bb23','01a17ecd-7c01-7f8f-be6e-16d40964911e','2026-11-04','2026-11-04 14:47:09.891'),('01a1cb0c-7470-7700-a31b-7341d83185df','01a17ecd-7b5b-71be-a97b-9d1c8278e25f','2026-11-11','2026-11-11 14:39:13.520'),('01a1cb18-6351-7ee8-9abb-10b5a04c9b92','01a17ecd-7c01-7f8f-be6e-16d40964911e','2026-11-11','2026-11-11 14:52:15.569'),('01a21957-8f6d-77c0-afc1-67f2a9eba15f','01a17ecd-7af7-77f0-82d8-cde3cdabeefd','2026-11-26','2026-11-26 19:31:38.489');
/*!40000 ALTER TABLE `activity_days` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `assignment_submissions`
--

DROP TABLE IF EXISTS `assignment_submissions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `assignment_submissions` (
  `id` char(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `assignment_id` char(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `student_id` char(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `content` mediumtext COLLATE utf8mb4_unicode_ci NOT NULL,
  `file_url` varchar(512) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `status` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'SUBMITTED',
  `score` int(11) DEFAULT NULL,
  `feedback` mediumtext COLLATE utf8mb4_unicode_ci,
  `submitted_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `graded_at` datetime(3) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `assignment_submissions_assignment_id_student_id_key` (`assignment_id`,`student_id`),
  KEY `assignment_submissions_student_id_foreign` (`student_id`),
  CONSTRAINT `assignment_submissions_assignment_id_foreign` FOREIGN KEY (`assignment_id`) REFERENCES `assignments` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `assignment_submissions_student_id_foreign` FOREIGN KEY (`student_id`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `assignment_submissions`
--

LOCK TABLES `assignment_submissions` WRITE;
/*!40000 ALTER TABLE `assignment_submissions` DISABLE KEYS */;
INSERT INTO `assignment_submissions` VALUES ('01a17ecd-b7bc-7ad8-8ea6-2b9a1c395dbf','01a17ecd-8e72-7f06-999c-5db5945e51eb','01a17ecd-85a0-75a8-8920-670ee2d157c8','def area(w, h):\n    return w * h\nprint(area(3, 4))',NULL,'SUBMITTED',NULL,NULL,'2026-10-27 19:19:33.564',NULL),('01a17ecd-b7de-7dc0-a0d8-a4fbaaca17e0','01a17ecd-8e3b-72b7-a932-7f52a5cd22ec','01a17ecd-85c5-712b-a049-52f2a41391e7','for i in range(1, 11):\n    print(f\'7 x {i} = {7 * i}\')',NULL,'SUBMITTED',NULL,NULL,'2026-10-27 19:19:33.598',NULL),('01a17ecd-b83f-750b-bb0e-3854f3273778','01a17ecd-8f64-7a45-9ada-bf82f7ba1aa6','01a17ecd-8583-7b3a-b9eb-e484594900c9','const squares = (arr) => arr.filter(n => n % 2 === 0).map(n => n * n);',NULL,'SUBMITTED',NULL,NULL,'2026-10-27 19:19:33.695',NULL),('01a17ecd-b863-732f-b5d8-22156b339755','01a17ecd-906f-704a-83cc-1e9b2dac90bb','01a17ecd-8660-7c11-a02e-b3a1524d338a','SELECT c.name, COALESCE(SUM(o.total), 0) FROM clients c LEFT JOIN orders o ON o.client_id = c.id GROUP BY c.name;',NULL,'SUBMITTED',NULL,NULL,'2026-10-27 19:19:33.731',NULL),('01a17ecd-b883-7dc1-a731-3eec62890956','01a17ecd-9137-7ad5-be4e-cd91aa432c18','01a17ecd-8626-763c-9a43-80d46ed4555c','Ссылка на файл Figma: карточка товара на auto layout с вариантами ширины.',NULL,'GRADED',90,NULL,'2026-10-27 19:19:33.763','2026-10-31 11:42:09.032'),('01a17ecd-b8a6-7c2c-b786-ecad70249af6','01a17ecd-9118-7f28-b6d6-83e384998872','01a17ecd-8608-7b04-a206-79170aedfcc0','PR #14 в учебном репозитории: добавил описание и ссылку на задачу.',NULL,'GRADED',95,'Отличный PR: понятное описание и небольшой размер. Так держать.','2026-10-27 19:19:33.798','2026-10-26 19:19:33.798'),('01a17ecd-b8c5-7d87-bdaa-f4f55b98a7f2','01a17ecd-8dd7-792e-9583-2a34da98f93b','01a17ecd-8583-7b3a-b9eb-e484594900c9','name = \'Анна\'; age = 24\nprint(f\'Привет, {name}! Тебе {age}.\')',NULL,'GRADED',90,'Хорошо, f-строка использована верно.','2026-10-27 19:19:33.829','2026-10-26 19:19:33.829'),('01a17ecd-b8f9-75f5-bb13-620e8f72772d','01a17ecd-8e3b-72b7-a932-7f52a5cd22ec','01a17ecd-7c01-7f8f-be6e-16d40964911e','for i in range(1, 11):\n    print(7 * i)',NULL,'GRADED',78,'Работает. В следующий раз выведите и множитель, так таблица читается лучше.','2026-10-27 19:19:33.881','2026-10-26 19:19:33.881'),('01a17ecd-b923-7860-bcde-e7650e5a2f02','01a17ecd-8fe9-7b40-875c-99a24d9de858','01a17ecd-85c5-712b-a049-52f2a41391e7','Галерея из шести карточек на Grid, три колонки, gap: 16px.',NULL,'GRADED',85,'Хорошая сетка. Добавьте адаптивность для телефона.','2026-10-27 19:19:33.923','2026-10-26 19:19:33.923'),('01a17ecd-b942-7cf6-9742-300cc724b46e','01a17ecd-8dd7-792e-9583-2a34da98f93b','01a17ecd-85e3-7a46-9e36-19f92d49b703','name = \'Артём\'\nprint(\'Привет\', name)',NULL,'GRADED',55,'Задание выполнено частично: добавьте возраст и используйте f-строку.','2026-10-27 19:19:33.954','2026-10-26 19:19:33.954');
/*!40000 ALTER TABLE `assignment_submissions` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `assignments`
--

DROP TABLE IF EXISTS `assignments`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `assignments` (
  `id` char(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `lesson_id` char(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `title` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` mediumtext COLLATE utf8mb4_unicode_ci,
  `max_score` int(11) NOT NULL DEFAULT '100',
  `due_date` datetime(3) DEFAULT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  KEY `assignments_lesson_id_foreign` (`lesson_id`),
  CONSTRAINT `assignments_lesson_id_foreign` FOREIGN KEY (`lesson_id`) REFERENCES `lessons` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `assignments`
--

LOCK TABLES `assignments` WRITE;
/*!40000 ALTER TABLE `assignments` DISABLE KEYS */;
INSERT INTO `assignments` VALUES ('01a17ecd-81b5-7d83-9c11-77dbff55316e','01a17ecd-7ede-75d7-bde5-9c9c86cf7b0f','Домашнее задание: сверстать страницу профиля','Сделайте адаптивную страницу профиля на Flexbox/Grid, приложите ссылку или файл решения.',100,'2026-11-03 19:19:19.733','2026-10-27 19:19:19.733'),('01a17ecd-8dd7-792e-9583-2a34da98f93b','01a17ecd-86c6-795c-a467-2853bcb0506a','Задание: Переменные и типы','Напишите программу, которая хранит имя и возраст и выводит приветствие f-строкой.',100,'2026-11-03 19:19:22.839','2026-10-27 19:19:22.839'),('01a17ecd-8e3b-72b7-a932-7f52a5cd22ec','01a17ecd-86e4-7be1-9c47-9ed3b006449b','Задание: Условия и циклы','Выведите таблицу умножения на 7 с помощью цикла for.',100,'2026-11-06 19:19:22.939','2026-10-27 19:19:22.939'),('01a17ecd-8e72-7f06-999c-5db5945e51eb','01a17ecd-877a-75c0-a3b2-579f0d0a39e3','Задание: Функции','Напишите функцию area(w, h), которая возвращает площадь прямоугольника.',100,'2026-11-09 19:19:22.994','2026-10-27 19:19:22.994'),('01a17ecd-8eb0-7149-81d6-0d7351210087','01a17ecd-87b8-74e3-a1d4-b2e96c38f518','Задание: Работа с файлами','Прочитайте текстовый файл и посчитайте число строк и слов.',100,'2026-11-12 19:19:23.056','2026-10-27 19:19:23.056'),('01a17ecd-8eec-7729-a6a9-450879b13b88','01a17ecd-8821-796b-b882-4f2090d783eb','Задание: Принципы композиции','Перерисуйте экран приложения так, чтобы главная кнопка была заметна за секунду.',100,'2026-11-03 19:19:23.116','2026-10-27 19:19:23.116'),('01a17ecd-8f21-7922-802f-bc5a269537ee','01a17ecd-8846-7b97-a945-a33410de3a88','Задание: Цвет и типографика','Подберите палитру из основного, нейтрального и семантических цветов.',100,'2026-11-06 19:19:23.169','2026-10-27 19:19:23.169'),('01a17ecd-8f46-7d5b-87b2-3c2477daa5e3','01a17ecd-8888-7334-8e78-e3fea4e11e34','Задание: Прототипы в Figma','Соберите кликабельный прототип онбординга из трёх экранов.',100,'2026-11-09 19:19:23.206','2026-10-27 19:19:23.206'),('01a17ecd-8f64-7a45-9ada-bf82f7ba1aa6','01a17ecd-88e9-729b-8c21-9dfe83b02f3c','Задание: Основы JS','Напишите функцию, которая возвращает квадраты чётных чисел из массива.',100,'2026-11-03 19:19:23.236','2026-10-27 19:19:23.236'),('01a17ecd-8f88-734b-8cc8-ef9352d7a6f1','01a17ecd-8974-71e4-8bc5-1c6d8b222b63','Задание: Компоненты','Сделайте компонент Card с заголовком и текстом из props.',100,'2026-11-06 19:19:23.272','2026-10-27 19:19:23.272'),('01a17ecd-8fa7-7177-8185-9d44e6027140','01a17ecd-89a9-7599-954e-fc1cb81d6754','Задание: Хуки','Сделайте счётчик с кнопками плюс и минус на useState.',100,'2026-11-09 19:19:23.303','2026-10-27 19:19:23.303'),('01a17ecd-8fcb-7c1a-9799-61b182406563','01a17ecd-8a3f-754c-a58d-388f60259f21','Задание: Разметка страницы','Разметьте страницу-визитку с шапкой, секциями и подвалом.',100,'2026-11-03 19:19:23.339','2026-10-27 19:19:23.339'),('01a17ecd-8fe9-7b40-875c-99a24d9de858','01a17ecd-8a81-7e82-9b06-71a48f84d7e4','Задание: Стили и сетка','Сверстайте галерею карточек на Grid в три колонки.',100,'2026-11-06 19:19:23.369','2026-10-27 19:19:23.369'),('01a17ecd-900e-7c47-9b97-df290427882d','01a17ecd-8aa6-7fa3-b6ad-da1650c84ec2','Задание: Адаптивная вёрстка','Сделайте сетку карточек, которая на телефоне превращается в одну колонку.',100,'2026-11-09 19:19:23.406','2026-10-27 19:19:23.406'),('01a17ecd-902c-7417-b284-c2753d413f78','01a17ecd-8b07-71f4-9d3f-f8b21cede940','Задание: Таблицы и SELECT','Выберите имена и города всех клиентов из таблицы customers.',100,'2026-11-03 19:19:23.436','2026-10-27 19:19:23.436'),('01a17ecd-9050-7aee-90eb-d155dcdf8ba7','01a17ecd-8b2b-7c23-8c87-96a1adcbe7ff','Задание: Фильтры и сортировка','Найдите заказы дороже 1000 рублей за последний месяц и отсортируйте по сумме.',100,'2026-11-06 19:19:23.472','2026-10-27 19:19:23.472'),('01a17ecd-906f-704a-83cc-1e9b2dac90bb','01a17ecd-8b6e-7273-abeb-5c8417e0cf97','Задание: JOIN: связи таблиц','Выведите клиентов с суммой их заказов, включая клиентов без заказов.',100,'2026-11-09 19:19:23.503','2026-10-27 19:19:23.503'),('01a17ecd-9093-7223-b412-26eb5c7ba427','01a17ecd-8b8c-79cf-a08a-f1c440350744','Задание: Группировка и агрегаты','Посчитайте выручку по месяцам и выберите месяцы выше среднего.',100,'2026-11-12 19:19:23.539','2026-10-27 19:19:23.539'),('01a17ecd-90d6-7099-8d48-3efb62f390c0','01a17ecd-8c0d-77ef-87f1-a1df71aaec9f','Задание: Первый репозиторий','Создайте репозиторий, добавьте README и сделайте три осмысленных коммита.',100,'2026-11-03 19:19:23.606','2026-10-27 19:19:23.606'),('01a17ecd-90f4-7e95-832d-c92c51a7816c','01a17ecd-8c4f-7e5b-9856-e338764b3064','Задание: Ветки и слияние','Создайте ветку feature, внесите изменения и слейте её в main.',100,'2026-11-06 19:19:23.636','2026-10-27 19:19:23.636'),('01a17ecd-9118-7f28-b6d6-83e384998872','01a17ecd-8c6d-7cc4-ab4e-dd313c95bb09','Задание: Pull request и ревью','Откройте PR со своими изменениями и оставьте ревью на чужой.',100,'2026-11-09 19:19:23.672','2026-10-27 19:19:23.672'),('01a17ecd-9137-7ad5-be4e-cd91aa432c18','01a17ecd-8ce2-7619-a3a7-18b48d02af82','Задание: Auto layout','Соберите карточку товара на auto layout, чтобы она растягивалась по ширине.',100,'2026-11-03 19:19:23.703','2026-10-27 19:19:23.703'),('01a17ecd-915b-72fc-b52f-ac39c5137063','01a17ecd-8d30-73c8-883c-e8e14dbef102','Задание: Компоненты и варианты','Создайте кнопку с вариантами default, hover и disabled.',100,'2026-11-06 19:19:23.739','2026-10-27 19:19:23.739'),('01a17ecd-9179-797f-ab7a-5500fdba4c5b','01a17ecd-8da5-7df2-ae29-3760a3ce9632','Задание: Интерактивные прототипы','Сделайте переключатель, который плавно двигает бегунок.',100,'2026-11-09 19:19:23.769','2026-10-27 19:19:23.769');
/*!40000 ALTER TABLE `assignments` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `audit_logs`
--

DROP TABLE IF EXISTS `audit_logs`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `audit_logs` (
  `id` char(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `user_id` char(36) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `actor` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `action` mediumtext COLLATE utf8mb4_unicode_ci NOT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  KEY `audit_logs_created_at_idx` (`created_at`),
  KEY `audit_logs_user_id_foreign` (`user_id`),
  CONSTRAINT `audit_logs_user_id_foreign` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `audit_logs`
--

LOCK TABLES `audit_logs` WRITE;
/*!40000 ALTER TABLE `audit_logs` DISABLE KEYS */;
INSERT INTO `audit_logs` VALUES ('01a17ecd-a42c-71c0-bdc4-42520a83db15','01a17ecd-7c01-7f8f-be6e-16d40964911e','Мария Студентова','Вход: STUDENT, пароль','2026-10-27 19:19:28.556'),('01a17ecd-a42d-7002-8ffa-2d0fae99e927','01a17ecd-7c01-7f8f-be6e-16d40964911e','Мария Студентова','Вход: STUDENT, пароль','2026-10-27 19:19:28.557'),('01a17ecd-c349-7d13-98a9-9498310c5545','01a17ecd-7af7-77f0-82d8-cde3cdabeefd','Анна Администратор','Вход: Администратор, 2FA пройдена','2026-10-27 19:19:36.521'),('01a17ecd-c36b-75e0-85dc-fe78ff192b13','01a17ecd-7af7-77f0-82d8-cde3cdabeefd','Анна Администратор','Курс «HTML и CSS с нуля» опубликован','2026-10-27 17:49:36.555'),('01a17ecd-c39b-7059-b2fa-36a5a1e6c226','01a17ecd-7af7-77f0-82d8-cde3cdabeefd','Анна Администратор','Курс «SQL и базы данных» опубликован','2026-10-27 16:19:36.603'),('01a17ecd-c3ec-7c37-9993-33ac8930e8d0','01a17ecd-7af7-77f0-82d8-cde3cdabeefd','Анна Администратор','Выдан сертификат: «HTML и CSS с нуля»','2026-10-27 14:49:36.684'),('01a17ecd-c42b-7445-a3dc-bcac197d928f','01a17ecd-7af7-77f0-82d8-cde3cdabeefd','Анна Администратор','Роль изменена: Александр Громов → Преподаватель','2026-10-27 13:19:36.747'),('01a17ecd-fae5-7419-bb4a-3db0ed5786e2','01a17ecd-7c01-7f8f-be6e-16d40964911e','Мария Студентова','Вход: STUDENT, пароль','2026-10-27 19:19:50.757'),('01a17ed3-0f44-7f28-afc0-ba91af1efd78','01a17ecd-7b5b-71be-a97b-9d1c8278e25f','Иван Преподаватель','Вход: TEACHER, пароль','2026-10-27 19:25:23.652'),('01a17ed3-10c4-7936-b820-4346e0f1257d','01a17ecd-7c01-7f8f-be6e-16d40964911e','Мария Студентова','Вход: STUDENT, пароль','2026-10-27 19:25:24.036'),('01a17ed3-53bf-7c6f-a04a-ad32b6ad7b3c','01a17ecd-7b5b-71be-a97b-9d1c8278e25f','Иван Преподаватель','Вход: TEACHER, пароль','2026-10-27 19:25:41.183'),('01a17ed3-6cb6-706d-8e5a-e6355d2b8e82','01a17ecd-7b5b-71be-a97b-9d1c8278e25f','Иван Преподаватель','Вход: TEACHER, пароль','2026-10-27 19:25:47.574'),('01a17ed3-8439-76cf-a7fc-d1c34d6c1a7a','01a17ecd-7b5b-71be-a97b-9d1c8278e25f','Иван Преподаватель','Вход: TEACHER, пароль','2026-10-27 19:25:53.593'),('01a17ed3-a0a1-7cbe-94c6-0d6e6b544731','01a17ecd-7af7-77f0-82d8-cde3cdabeefd','Анна Администратор','Вход: ADMIN, пароль','2026-10-27 19:26:00.865'),('01a17ed3-cc9e-7dee-9c19-7baecaee7ff1','01a17ecd-7af7-77f0-82d8-cde3cdabeefd','Анна Администратор','Вход: ADMIN, пароль','2026-10-27 19:26:12.126'),('01a17ed5-00d7-740d-835c-44b1f3c27f61','01a17ecd-7c01-7f8f-be6e-16d40964911e','Мария Студентова','Вход: STUDENT, пароль','2026-10-27 19:27:31.031'),('01a191c3-b501-7934-be8f-cef4be4688cc','01a17ecd-7af7-77f0-82d8-cde3cdabeefd','Анна Администратор','Вход: ADMIN, пароль','2026-10-31 11:41:24.609'),('01a191c3-f177-7e36-a5b5-c3fe4944da59','01a17ecd-7af7-77f0-82d8-cde3cdabeefd','Администратор','Роль изменена: Елена Миронова → ADMIN','2026-10-31 11:41:40.088'),('01a191c3-faa5-753d-99b0-ce5125468bc8','01a17ecd-7af7-77f0-82d8-cde3cdabeefd','Администратор','Роль изменена: Елена Миронова → TEACHER','2026-10-31 11:41:42.437'),('01a197fb-c718-74d0-bd69-eb648e0e77e9','01a17ecd-7c01-7f8f-be6e-16d40964911e','Мария Студентова','Вход: STUDENT, пароль','2026-11-01 16:40:22.552'),('01a19d27-9f3c-75ae-8f74-92ea7f29dccc','01a17ecd-7c01-7f8f-be6e-16d40964911e','Мария Студентова','Вход: STUDENT, пароль','2026-11-02 16:46:22.012'),('01a19d2f-9229-7986-aaba-ae2a781e9383','01a17ecd-7c01-7f8f-be6e-16d40964911e','Мария Студентова','Вход: STUDENT, пароль','2026-11-02 16:55:02.953'),('01a19d34-1363-7163-93fa-2428c12668a5','01a17ecd-7c01-7f8f-be6e-16d40964911e','Мария Студентова','Вход: STUDENT, пароль','2026-11-02 16:59:58.179'),('01a19d34-62fd-7d45-85fa-e5b7054efa5e','01a17ecd-7c01-7f8f-be6e-16d40964911e','Мария Студентова','Вход: STUDENT, пароль','2026-11-02 17:00:18.557'),('01a19d39-db40-7f5e-a178-39aa48e7062d','01a17ecd-7c01-7f8f-be6e-16d40964911e','Мария Студентова','Вход: STUDENT, пароль','2026-11-02 17:06:17.024'),('01a19d3c-3fb9-7b87-8ad9-6cd6ce76e1d3','01a17ecd-7c01-7f8f-be6e-16d40964911e','Мария Студентова','Вход: STUDENT, пароль','2026-11-02 17:08:53.817'),('01a19d3c-6c3e-7436-913d-cb19cbc6c7ec','01a17ecd-7c01-7f8f-be6e-16d40964911e','Мария Студентова','Вход: STUDENT, пароль','2026-11-02 17:09:05.214'),('01a1a707-3513-7d4b-aaf9-39268cbf91e1','01a17ecd-7c01-7f8f-be6e-16d40964911e','Мария Студентова','Вход: STUDENT, пароль','2026-11-04 14:47:09.843'),('01a1a708-6827-7517-b560-cd8a172fb037','01a17ecd-7c01-7f8f-be6e-16d40964911e','Мария Студентова','Вход: STUDENT, пароль','2026-11-04 14:48:28.455'),('01a1cb0c-7446-719e-bda2-e3130fdda429','01a17ecd-7b5b-71be-a97b-9d1c8278e25f','Иван Преподаватель','Вход: TEACHER, пароль','2026-11-11 14:39:13.478'),('01a1cb18-632c-77b2-9f42-9caab26fdc00','01a17ecd-7c01-7f8f-be6e-16d40964911e','Мария Студентова','Вход: STUDENT, пароль','2026-11-11 14:52:15.532'),('01a1cb22-dd91-7e1c-99b7-2d13b22e2df0','01a17ecd-7c01-7f8f-be6e-16d40964911e','Мария Студентова','Вход: STUDENT, пароль','2026-11-11 15:03:42.225'),('01a1cb22-fbc5-7a63-bb47-5a25734522bb','01a17ecd-7b5b-71be-a97b-9d1c8278e25f','Иван Преподаватель','Вход: TEACHER, пароль','2026-11-11 15:03:49.957'),('01a21957-8f41-79cc-badf-2c72d75ae3e3','01a17ecd-7af7-77f0-82d8-cde3cdabeefd','Анна Администратор','Вход: ADMIN, пароль','2026-11-26 19:31:38.433'),('01a21957-a647-714b-af32-56623b50b946','01a17ecd-7af7-77f0-82d8-cde3cdabeefd','Анна Администратор','Сформирован отчёт «Отчёт о записях на курсы» за 01.10.2026 — 15.10.2026 (pdf)','2026-11-26 19:31:44.327'),('01a21957-a736-7559-8fac-714f06057d4e','01a17ecd-7af7-77f0-82d8-cde3cdabeefd','Анна Администратор','Сформирован отчёт «Отчёт о записях на курсы» за 01.10.2026 — 15.10.2026 (xlsx)','2026-11-26 19:31:44.566'),('01a21957-a7f7-77c9-9d4f-bba6cc0c3a4d','01a17ecd-7af7-77f0-82d8-cde3cdabeefd','Анна Администратор','Сформирован отчёт «Отчёт о записях на курсы» за 01.10.2026 — 15.10.2026 (docx)','2026-11-26 19:31:44.759'),('01a21957-a97b-7893-aa36-f730cc2cefa6','01a17ecd-7af7-77f0-82d8-cde3cdabeefd','Анна Администратор','Сформирован отчёт «Отчёт о записях на курсы» за 01.10.2026 — 15.10.2026 (zip)','2026-11-26 19:31:45.147'),('01a21958-6d6e-704b-be54-db5d218284c9','01a17ecd-7af7-77f0-82d8-cde3cdabeefd','Анна Администратор','Вход: ADMIN, пароль','2026-11-26 19:32:35.310');
/*!40000 ALTER TABLE `audit_logs` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `cache`
--

DROP TABLE IF EXISTS `cache`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `cache` (
  `key` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `value` mediumtext COLLATE utf8mb4_unicode_ci NOT NULL,
  `expiration` bigint(20) NOT NULL,
  PRIMARY KEY (`key`),
  KEY `cache_expiration_index` (`expiration`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `cache`
--

LOCK TABLES `cache` WRITE;
/*!40000 ALTER TABLE `cache` DISABLE KEYS */;
INSERT INTO `cache` VALUES ('skillup_cache5696cb0a09ed2d5fdc602f10842aec0e','i:2;',1795721557),('skillup_cache5696cb0a09ed2d5fdc602f10842aec0e:timer','i:1795721557;',1795721557),('skillup_cachecb559d3e07641729a06c09b54c1087ee','i:2;',1795721557),('skillup_cachecb559d3e07641729a06c09b54c1087ee:timer','i:1795721557;',1795721557),('skillup_cachefb4a80e0ee128e412741aa8ff57b24b3','i:5;',1795721875),('skillup_cachefb4a80e0ee128e412741aa8ff57b24b3:timer','i:1795721875;',1795721875),('skillup_cachemedia:capabilities','a:2:{s:6:\"ffmpeg\";b:0;s:7:\"whisper\";b:0;}',1795721559),('skillup_cacheskillup:public:courses:keys:v1','a:1:{i:0;s:58:\"skillup:public:courses:v1:ff686a500ac8384addd774967c2fce90\";}',1795722697),('skillup_cacheskillup:public:courses:v1','a:8:{i:0;a:11:{s:2:\"id\";s:36:\"01a17ecd-8c93-770b-a5fc-e7d9aab76602\";s:5:\"title\";s:45:\"Figma: прототипы и анимации\";s:11:\"description\";s:126:\"Auto layout, компоненты с вариантами и интерактивные прототипы со Smart animate.\";s:5:\"track\";i:1;s:7:\"teacher\";a:2:{s:2:\"id\";s:36:\"01a17ecd-84d0-7750-81ec-65a140f6b260\";s:8:\"fullName\";s:27:\"Елена Миронова\";}s:12:\"modulesCount\";i:2;s:12:\"lessonsCount\";i:3;s:13:\"studentsCount\";i:3;s:6:\"rating\";a:2:{s:5:\"count\";i:0;s:7:\"average\";N;}s:9:\"createdAt\";s:24:\"2026-10-27T19:19:22.515Z\";s:10:\"categories\";a:3:{i:0;a:4:{s:2:\"id\";s:36:\"01a21956-ada7-78bc-934e-04040484537a\";s:4:\"name\";s:32:\"Прототипирование\";s:4:\"slug\";s:16:\"prototipirovanie\";s:4:\"kind\";s:9:\"DIRECTION\";}i:1;a:4:{s:2:\"id\";s:36:\"01a21956-ae99-7530-a46c-cbf118bfc2fa\";s:4:\"name\";s:36:\"С проверкой заданий\";s:4:\"slug\";s:19:\"s-proverkoi-zadanii\";s:4:\"kind\";s:6:\"FORMAT\";}i:2;a:4:{s:2:\"id\";s:36:\"01a21956-b04c-72f1-a928-240c2d5f6d6c\";s:4:\"name\";s:13:\"С базой\";s:4:\"slug\";s:7:\"s-bazoi\";s:4:\"kind\";s:5:\"LEVEL\";}}}i:1;a:11:{s:2:\"id\";s:36:\"01a17ecd-8bb2-7f12-81cb-ac0b8179f66c\";s:5:\"title\";s:38:\"Git и командная работа\";s:11:\"description\";s:148:\"Контроль версий и командный процесс: коммиты, ветки, слияния, pull request и ревью кода.\";s:5:\"track\";i:0;s:7:\"teacher\";a:2:{s:2:\"id\";s:36:\"01a17ecd-853f-77fc-9825-f333655cbb4b\";s:8:\"fullName\";s:27:\"Дмитрий Карпов\";}s:12:\"modulesCount\";i:2;s:12:\"lessonsCount\";i:3;s:13:\"studentsCount\";i:3;s:6:\"rating\";a:2:{s:5:\"count\";i:0;s:7:\"average\";N;}s:9:\"createdAt\";s:24:\"2026-10-27T19:19:22.290Z\";s:10:\"categories\";a:3:{i:0;a:4:{s:2:\"id\";s:36:\"01a21956-ac64-742d-b016-732594957ac9\";s:4:\"name\";s:7:\"Backend\";s:4:\"slug\";s:7:\"backend\";s:4:\"kind\";s:9:\"DIRECTION\";}i:1;a:4:{s:2:\"id\";s:36:\"01a21956-ae99-7530-a46c-cbf118bfc2fa\";s:4:\"name\";s:36:\"С проверкой заданий\";s:4:\"slug\";s:19:\"s-proverkoi-zadanii\";s:4:\"kind\";s:6:\"FORMAT\";}i:2;a:4:{s:2:\"id\";s:36:\"01a21956-b04c-72f1-a928-240c2d5f6d6c\";s:4:\"name\";s:13:\"С базой\";s:4:\"slug\";s:7:\"s-bazoi\";s:4:\"kind\";s:5:\"LEVEL\";}}}i:2;a:11:{s:2:\"id\";s:36:\"01a17ecd-8ac6-75ce-818b-6190785945c5\";s:5:\"title\";s:28:\"SQL и базы данных\";s:11:\"description\";s:172:\"Реляционные базы данных и язык SQL: выборки, фильтры, соединения таблиц, группировка и агрегаты.\";s:5:\"track\";i:0;s:7:\"teacher\";a:2:{s:2:\"id\";s:36:\"01a17ecd-855e-7c39-a3ca-ae75996b62c2\";s:8:\"fullName\";s:31:\"Александр Громов\";}s:12:\"modulesCount\";i:2;s:12:\"lessonsCount\";i:4;s:13:\"studentsCount\";i:4;s:6:\"rating\";a:2:{s:5:\"count\";i:0;s:7:\"average\";N;}s:9:\"createdAt\";s:24:\"2026-10-27T19:19:22.054Z\";s:10:\"categories\";a:3:{i:0;a:4:{s:2:\"id\";s:36:\"01a21956-ac84-744e-b561-ef4673da9b91\";s:4:\"name\";s:21:\"Базы данных\";s:4:\"slug\";s:11:\"bazy-dannyx\";s:4:\"kind\";s:9:\"DIRECTION\";}i:1;a:4:{s:2:\"id\";s:36:\"01a21956-ae99-7530-a46c-cbf118bfc2fa\";s:4:\"name\";s:36:\"С проверкой заданий\";s:4:\"slug\";s:19:\"s-proverkoi-zadanii\";s:4:\"kind\";s:6:\"FORMAT\";}i:2;a:4:{s:2:\"id\";s:36:\"01a21956-b04c-72f1-a928-240c2d5f6d6c\";s:4:\"name\";s:13:\"С базой\";s:4:\"slug\";s:7:\"s-bazoi\";s:4:\"kind\";s:5:\"LEVEL\";}}}i:3;a:11:{s:2:\"id\";s:36:\"01a17ecd-89e8-7400-bd83-4d491739130e\";s:5:\"title\";s:23:\"HTML и CSS с нуля\";s:11:\"description\";s:161:\"Вёрстка страниц с нуля: семантическая разметка, Flexbox, Grid и адаптивность под любые экраны.\";s:5:\"track\";i:0;s:7:\"teacher\";a:2:{s:2:\"id\";s:36:\"01a17ecd-853f-77fc-9825-f333655cbb4b\";s:8:\"fullName\";s:27:\"Дмитрий Карпов\";}s:12:\"modulesCount\";i:2;s:12:\"lessonsCount\";i:3;s:13:\"studentsCount\";i:5;s:6:\"rating\";a:2:{s:5:\"count\";i:0;s:7:\"average\";N;}s:9:\"createdAt\";s:24:\"2026-10-27T19:19:21.832Z\";s:10:\"categories\";a:3:{i:0;a:4:{s:2:\"id\";s:36:\"01a21956-abd5-75f1-86d1-7cfaf3c1c3f0\";s:4:\"name\";s:8:\"Frontend\";s:4:\"slug\";s:8:\"frontend\";s:4:\"kind\";s:9:\"DIRECTION\";}i:1;a:4:{s:2:\"id\";s:36:\"01a21956-ae99-7530-a46c-cbf118bfc2fa\";s:4:\"name\";s:36:\"С проверкой заданий\";s:4:\"slug\";s:19:\"s-proverkoi-zadanii\";s:4:\"kind\";s:6:\"FORMAT\";}i:2;a:4:{s:2:\"id\";s:36:\"01a21956-b04c-72f1-a928-240c2d5f6d6c\";s:4:\"name\";s:13:\"С базой\";s:4:\"slug\";s:7:\"s-bazoi\";s:4:\"kind\";s:5:\"LEVEL\";}}}i:4;a:11:{s:2:\"id\";s:36:\"01a17ecd-88a7-7a05-80f5-52a7d80c68ad\";s:5:\"title\";s:19:\"JavaScript и React\";s:11:\"description\";s:126:\"Современный JavaScript и React: компоненты, props, состояние и хуки на практике.\";s:5:\"track\";i:0;s:7:\"teacher\";a:2:{s:2:\"id\";s:36:\"01a17ecd-853f-77fc-9825-f333655cbb4b\";s:8:\"fullName\";s:27:\"Дмитрий Карпов\";}s:12:\"modulesCount\";i:2;s:12:\"lessonsCount\";i:3;s:13:\"studentsCount\";i:5;s:6:\"rating\";a:2:{s:5:\"count\";i:0;s:7:\"average\";N;}s:9:\"createdAt\";s:24:\"2026-10-27T19:19:21.511Z\";s:10:\"categories\";a:3:{i:0;a:4:{s:2:\"id\";s:36:\"01a21956-abd5-75f1-86d1-7cfaf3c1c3f0\";s:4:\"name\";s:8:\"Frontend\";s:4:\"slug\";s:8:\"frontend\";s:4:\"kind\";s:9:\"DIRECTION\";}i:1;a:4:{s:2:\"id\";s:36:\"01a21956-ae99-7530-a46c-cbf118bfc2fa\";s:4:\"name\";s:36:\"С проверкой заданий\";s:4:\"slug\";s:19:\"s-proverkoi-zadanii\";s:4:\"kind\";s:6:\"FORMAT\";}i:2;a:4:{s:2:\"id\";s:36:\"01a21956-b04c-72f1-a928-240c2d5f6d6c\";s:4:\"name\";s:13:\"С базой\";s:4:\"slug\";s:7:\"s-bazoi\";s:4:\"kind\";s:5:\"LEVEL\";}}}i:5;a:11:{s:2:\"id\";s:36:\"01a17ecd-87d8-7a4a-bcb0-beb66ddede9e\";s:5:\"title\";s:32:\"UI/UX-дизайн: основы\";s:11:\"description\";s:169:\"Композиция, цвет, типографика и первые прототипы: как сделать интерфейс понятным и красивым.\";s:5:\"track\";i:1;s:7:\"teacher\";a:2:{s:2:\"id\";s:36:\"01a17ecd-84d0-7750-81ec-65a140f6b260\";s:8:\"fullName\";s:27:\"Елена Миронова\";}s:12:\"modulesCount\";i:2;s:12:\"lessonsCount\";i:3;s:13:\"studentsCount\";i:5;s:6:\"rating\";a:2:{s:5:\"count\";i:0;s:7:\"average\";N;}s:9:\"createdAt\";s:24:\"2026-10-27T19:19:21.304Z\";s:10:\"categories\";a:3:{i:0;a:4:{s:2:\"id\";s:36:\"01a21956-acf8-7d50-8641-63900516e001\";s:4:\"name\";s:5:\"UI/UX\";s:4:\"slug\";s:4:\"uiux\";s:4:\"kind\";s:9:\"DIRECTION\";}i:1;a:4:{s:2:\"id\";s:36:\"01a21956-ae99-7530-a46c-cbf118bfc2fa\";s:4:\"name\";s:36:\"С проверкой заданий\";s:4:\"slug\";s:19:\"s-proverkoi-zadanii\";s:4:\"kind\";s:6:\"FORMAT\";}i:2;a:4:{s:2:\"id\";s:36:\"01a21956-b04c-72f1-a928-240c2d5f6d6c\";s:4:\"name\";s:13:\"С базой\";s:4:\"slug\";s:7:\"s-bazoi\";s:4:\"kind\";s:5:\"LEVEL\";}}}i:6;a:11:{s:2:\"id\";s:36:\"01a17ecd-8685-75bd-812c-3157919d98f3\";s:5:\"title\";s:34:\"Python для начинающих\";s:11:\"description\";s:202:\"Первый язык программирования: переменные, условия, циклы, функции и работа с файлами на практических заданиях.\";s:5:\"track\";i:0;s:7:\"teacher\";a:2:{s:2:\"id\";s:36:\"01a17ecd-7b5b-71be-a97b-9d1c8278e25f\";s:8:\"fullName\";s:35:\"Иван Преподаватель\";}s:12:\"modulesCount\";i:2;s:12:\"lessonsCount\";i:4;s:13:\"studentsCount\";i:6;s:6:\"rating\";a:2:{s:5:\"count\";i:0;s:7:\"average\";N;}s:9:\"createdAt\";s:24:\"2026-10-27T19:19:20.965Z\";s:10:\"categories\";a:3:{i:0;a:4:{s:2:\"id\";s:36:\"01a21956-ac64-742d-b016-732594957ac9\";s:4:\"name\";s:7:\"Backend\";s:4:\"slug\";s:7:\"backend\";s:4:\"kind\";s:9:\"DIRECTION\";}i:1;a:4:{s:2:\"id\";s:36:\"01a21956-ae99-7530-a46c-cbf118bfc2fa\";s:4:\"name\";s:36:\"С проверкой заданий\";s:4:\"slug\";s:19:\"s-proverkoi-zadanii\";s:4:\"kind\";s:6:\"FORMAT\";}i:2;a:4:{s:2:\"id\";s:36:\"01a21956-b04c-72f1-a928-240c2d5f6d6c\";s:4:\"name\";s:13:\"С базой\";s:4:\"slug\";s:7:\"s-bazoi\";s:4:\"kind\";s:5:\"LEVEL\";}}}i:7;a:11:{s:2:\"id\";s:36:\"01a17ecd-7e34-79e8-97ea-aa7c04cc0998\";s:5:\"title\";s:40:\"Основы веб-разработки\";s:11:\"description\";s:102:\"React, TypeScript и современный фронтенд для студентов 18–35 лет.\";s:5:\"track\";i:0;s:7:\"teacher\";a:2:{s:2:\"id\";s:36:\"01a17ecd-7b5b-71be-a97b-9d1c8278e25f\";s:8:\"fullName\";s:35:\"Иван Преподаватель\";}s:12:\"modulesCount\";i:2;s:12:\"lessonsCount\";i:3;s:13:\"studentsCount\";i:5;s:6:\"rating\";a:2:{s:5:\"count\";i:0;s:7:\"average\";N;}s:9:\"createdAt\";s:24:\"2026-10-27T19:19:18.836Z\";s:10:\"categories\";a:3:{i:0;a:4:{s:2:\"id\";s:36:\"01a21956-abd5-75f1-86d1-7cfaf3c1c3f0\";s:4:\"name\";s:8:\"Frontend\";s:4:\"slug\";s:8:\"frontend\";s:4:\"kind\";s:9:\"DIRECTION\";}i:1;a:4:{s:2:\"id\";s:36:\"01a21956-ae99-7530-a46c-cbf118bfc2fa\";s:4:\"name\";s:36:\"С проверкой заданий\";s:4:\"slug\";s:19:\"s-proverkoi-zadanii\";s:4:\"kind\";s:6:\"FORMAT\";}i:2;a:4:{s:2:\"id\";s:36:\"01a21956-b04c-72f1-a928-240c2d5f6d6c\";s:4:\"name\";s:13:\"С базой\";s:4:\"slug\";s:7:\"s-bazoi\";s:4:\"kind\";s:5:\"LEVEL\";}}}}',1795722096),('skillup_cacheskillup:public:courses:v1:ff686a500ac8384addd774967c2fce90','a:3:{i:0;a:11:{s:2:\"id\";s:36:\"01a17ecd-89e8-7400-bd83-4d491739130e\";s:5:\"title\";s:23:\"HTML и CSS с нуля\";s:11:\"description\";s:161:\"Вёрстка страниц с нуля: семантическая разметка, Flexbox, Grid и адаптивность под любые экраны.\";s:5:\"track\";i:0;s:7:\"teacher\";a:2:{s:2:\"id\";s:36:\"01a17ecd-853f-77fc-9825-f333655cbb4b\";s:8:\"fullName\";s:27:\"Дмитрий Карпов\";}s:12:\"modulesCount\";i:2;s:12:\"lessonsCount\";i:3;s:13:\"studentsCount\";i:5;s:6:\"rating\";a:2:{s:5:\"count\";i:0;s:7:\"average\";N;}s:9:\"createdAt\";s:24:\"2026-10-27T19:19:21.832Z\";s:10:\"categories\";a:3:{i:0;a:4:{s:2:\"id\";s:36:\"01a21956-abd5-75f1-86d1-7cfaf3c1c3f0\";s:4:\"name\";s:8:\"Frontend\";s:4:\"slug\";s:8:\"frontend\";s:4:\"kind\";s:9:\"DIRECTION\";}i:1;a:4:{s:2:\"id\";s:36:\"01a21956-ae99-7530-a46c-cbf118bfc2fa\";s:4:\"name\";s:36:\"С проверкой заданий\";s:4:\"slug\";s:19:\"s-proverkoi-zadanii\";s:4:\"kind\";s:6:\"FORMAT\";}i:2;a:4:{s:2:\"id\";s:36:\"01a21956-b04c-72f1-a928-240c2d5f6d6c\";s:4:\"name\";s:13:\"С базой\";s:4:\"slug\";s:7:\"s-bazoi\";s:4:\"kind\";s:5:\"LEVEL\";}}}i:1;a:11:{s:2:\"id\";s:36:\"01a17ecd-88a7-7a05-80f5-52a7d80c68ad\";s:5:\"title\";s:19:\"JavaScript и React\";s:11:\"description\";s:126:\"Современный JavaScript и React: компоненты, props, состояние и хуки на практике.\";s:5:\"track\";i:0;s:7:\"teacher\";a:2:{s:2:\"id\";s:36:\"01a17ecd-853f-77fc-9825-f333655cbb4b\";s:8:\"fullName\";s:27:\"Дмитрий Карпов\";}s:12:\"modulesCount\";i:2;s:12:\"lessonsCount\";i:3;s:13:\"studentsCount\";i:5;s:6:\"rating\";a:2:{s:5:\"count\";i:0;s:7:\"average\";N;}s:9:\"createdAt\";s:24:\"2026-10-27T19:19:21.511Z\";s:10:\"categories\";a:3:{i:0;a:4:{s:2:\"id\";s:36:\"01a21956-abd5-75f1-86d1-7cfaf3c1c3f0\";s:4:\"name\";s:8:\"Frontend\";s:4:\"slug\";s:8:\"frontend\";s:4:\"kind\";s:9:\"DIRECTION\";}i:1;a:4:{s:2:\"id\";s:36:\"01a21956-ae99-7530-a46c-cbf118bfc2fa\";s:4:\"name\";s:36:\"С проверкой заданий\";s:4:\"slug\";s:19:\"s-proverkoi-zadanii\";s:4:\"kind\";s:6:\"FORMAT\";}i:2;a:4:{s:2:\"id\";s:36:\"01a21956-b04c-72f1-a928-240c2d5f6d6c\";s:4:\"name\";s:13:\"С базой\";s:4:\"slug\";s:7:\"s-bazoi\";s:4:\"kind\";s:5:\"LEVEL\";}}}i:2;a:11:{s:2:\"id\";s:36:\"01a17ecd-7e34-79e8-97ea-aa7c04cc0998\";s:5:\"title\";s:40:\"Основы веб-разработки\";s:11:\"description\";s:102:\"React, TypeScript и современный фронтенд для студентов 18–35 лет.\";s:5:\"track\";i:0;s:7:\"teacher\";a:2:{s:2:\"id\";s:36:\"01a17ecd-7b5b-71be-a97b-9d1c8278e25f\";s:8:\"fullName\";s:35:\"Иван Преподаватель\";}s:12:\"modulesCount\";i:2;s:12:\"lessonsCount\";i:3;s:13:\"studentsCount\";i:5;s:6:\"rating\";a:2:{s:5:\"count\";i:0;s:7:\"average\";N;}s:9:\"createdAt\";s:24:\"2026-10-27T19:19:18.836Z\";s:10:\"categories\";a:3:{i:0;a:4:{s:2:\"id\";s:36:\"01a21956-abd5-75f1-86d1-7cfaf3c1c3f0\";s:4:\"name\";s:8:\"Frontend\";s:4:\"slug\";s:8:\"frontend\";s:4:\"kind\";s:9:\"DIRECTION\";}i:1;a:4:{s:2:\"id\";s:36:\"01a21956-ae99-7530-a46c-cbf118bfc2fa\";s:4:\"name\";s:36:\"С проверкой заданий\";s:4:\"slug\";s:19:\"s-proverkoi-zadanii\";s:4:\"kind\";s:6:\"FORMAT\";}i:2;a:4:{s:2:\"id\";s:36:\"01a21956-b04c-72f1-a928-240c2d5f6d6c\";s:4:\"name\";s:13:\"С базой\";s:4:\"slug\";s:7:\"s-bazoi\";s:4:\"kind\";s:5:\"LEVEL\";}}}}',1795722097),('skillup_cacheskillup.settings','a:0:{}',2111081443);
/*!40000 ALTER TABLE `cache` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `cache_locks`
--

DROP TABLE IF EXISTS `cache_locks`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `cache_locks` (
  `key` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `owner` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `expiration` bigint(20) NOT NULL,
  PRIMARY KEY (`key`),
  KEY `cache_locks_expiration_index` (`expiration`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `cache_locks`
--

LOCK TABLES `cache_locks` WRITE;
/*!40000 ALTER TABLE `cache_locks` DISABLE KEYS */;
/*!40000 ALTER TABLE `cache_locks` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `categories`
--

DROP TABLE IF EXISTS `categories`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `categories` (
  `id` char(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `parent_id` char(36) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `name` varchar(120) COLLATE utf8mb4_unicode_ci NOT NULL,
  `slug` varchar(140) COLLATE utf8mb4_unicode_ci NOT NULL,
  `kind` varchar(40) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'DIRECTION',
  `description` text COLLATE utf8mb4_unicode_ci,
  `order_num` smallint(5) unsigned NOT NULL DEFAULT '0',
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `categories_slug_key` (`slug`),
  KEY `categories_parent_order_idx` (`parent_id`,`order_num`),
  KEY `categories_kind_idx` (`kind`),
  CONSTRAINT `categories_parent_id_foreign` FOREIGN KEY (`parent_id`) REFERENCES `categories` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `categories`
--

LOCK TABLES `categories` WRITE;
/*!40000 ALTER TABLE `categories` DISABLE KEYS */;
INSERT INTO `categories` VALUES ('01a21956-abac-7266-8e6f-8f40d4aec241',NULL,'Программирование','programmirovanie','DIRECTION',NULL,1,'2026-11-26 19:30:40.172'),('01a21956-abd5-75f1-86d1-7cfaf3c1c3f0','01a21956-abac-7266-8e6f-8f40d4aec241','Frontend','frontend','DIRECTION',NULL,1,'2026-11-26 19:30:40.213'),('01a21956-ac29-7b65-9180-3f9ef443b62b','01a21956-abd5-75f1-86d1-7cfaf3c1c3f0','HTML и CSS','html-i-css','DIRECTION',NULL,1,'2026-11-26 19:30:40.297'),('01a21956-ac49-760f-a095-6a85cc3ed5a3','01a21956-abd5-75f1-86d1-7cfaf3c1c3f0','JavaScript и фреймворки','javascript-i-freimvorki','DIRECTION',NULL,2,'2026-11-26 19:30:40.329'),('01a21956-ac64-742d-b016-732594957ac9','01a21956-abac-7266-8e6f-8f40d4aec241','Backend','backend','DIRECTION',NULL,2,'2026-11-26 19:30:40.356'),('01a21956-ac84-744e-b561-ef4673da9b91','01a21956-abac-7266-8e6f-8f40d4aec241','Базы данных','bazy-dannyx','DIRECTION',NULL,3,'2026-11-26 19:30:40.388'),('01a21956-ac9e-70bd-abd5-8c80ce9b8e1a','01a21956-ac84-744e-b561-ef4673da9b91','SQL-запросы','sql-zaprosy','DIRECTION',NULL,1,'2026-11-26 19:30:40.414'),('01a21956-acbe-7b0a-b521-bff28f6d6cae','01a21956-ac84-744e-b561-ef4673da9b91','Проектирование схем','proektirovanie-sxem','DIRECTION',NULL,2,'2026-11-26 19:30:40.446'),('01a21956-acd9-71d5-a621-a088f0c53752',NULL,'Дизайн','dizain','DIRECTION',NULL,2,'2026-11-26 19:30:40.473'),('01a21956-acf8-7d50-8641-63900516e001','01a21956-acd9-71d5-a621-a088f0c53752','UI/UX','uiux','DIRECTION',NULL,1,'2026-11-26 19:30:40.504'),('01a21956-ad43-7f2b-a5a1-7052646222de','01a21956-acf8-7d50-8641-63900516e001','Исследования','issledovaniya','DIRECTION',NULL,1,'2026-11-26 19:30:40.579'),('01a21956-ad75-7433-ab9c-40a945761238','01a21956-acf8-7d50-8641-63900516e001','Дизайн-системы','dizain-sistemy','DIRECTION',NULL,2,'2026-11-26 19:30:40.629'),('01a21956-ada7-78bc-934e-04040484537a','01a21956-acd9-71d5-a621-a088f0c53752','Прототипирование','prototipirovanie','DIRECTION',NULL,2,'2026-11-26 19:30:40.679'),('01a21956-adca-71a1-9be2-b672c3d13a53','01a21956-acd9-71d5-a621-a088f0c53752','Графика','grafika','DIRECTION',NULL,3,'2026-11-26 19:30:40.714'),('01a21956-adea-768f-8312-983d5b73c28f',NULL,'Аналитика','analitika','DIRECTION',NULL,3,'2026-11-26 19:30:40.746'),('01a21956-ae05-7e46-99d0-5a395860caa7','01a21956-adea-768f-8312-983d5b73c28f','Анализ данных','analiz-dannyx','DIRECTION',NULL,1,'2026-11-26 19:30:40.773'),('01a21956-ae24-790e-905a-efc93f3f02d4','01a21956-adea-768f-8312-983d5b73c28f','Отчётность','otcyotnost','DIRECTION',NULL,2,'2026-11-26 19:30:40.804'),('01a21956-ae3f-72fb-a4f9-1075fb71e919','01a21956-adea-768f-8312-983d5b73c28f','BI-дашборды','bi-dasbordy','DIRECTION',NULL,3,'2026-11-26 19:30:40.831'),('01a21956-ae5e-7d61-89c4-a936215908f0',NULL,'Онлайн-курс','onlain-kurs','FORMAT',NULL,4,'2026-11-26 19:30:40.862'),('01a21956-ae79-7222-ae60-6cc04df17ead','01a21956-ae5e-7d61-89c4-a936215908f0','Самостоятельный','samostoyatelnyi','FORMAT',NULL,1,'2026-11-26 19:30:40.889'),('01a21956-ae99-7530-a46c-cbf118bfc2fa','01a21956-ae5e-7d61-89c4-a936215908f0','С проверкой заданий','s-proverkoi-zadanii','FORMAT',NULL,2,'2026-11-26 19:30:40.921'),('01a21956-aeb4-7199-aa31-7ae6b59bb60f','01a21956-ae5e-7d61-89c4-a936215908f0','С вебинарами','s-vebinarami','FORMAT',NULL,3,'2026-11-26 19:30:40.948'),('01a21956-aed3-7855-9cb1-f113baf206dd',NULL,'Вебинар','vebinar','FORMAT',NULL,5,'2026-11-26 19:30:40.979'),('01a21956-aeee-7a7a-b93e-89d395a0fbec','01a21956-aed3-7855-9cb1-f113baf206dd','Разбор кейсов','razbor-keisov','FORMAT',NULL,1,'2026-11-26 19:30:41.006'),('01a21956-af0e-70b7-b845-7f20d866958b','01a21956-aed3-7855-9cb1-f113baf206dd','Открытый урок','otkrytyi-urok','FORMAT',NULL,2,'2026-11-26 19:30:41.038'),('01a21956-af28-7e8b-ae1f-adffbd7cf3da','01a21956-aed3-7855-9cb1-f113baf206dd','Мастер-класс','master-klass','FORMAT',NULL,3,'2026-11-26 19:30:41.064'),('01a21956-af48-7352-9b9f-7a2fef411914',NULL,'Семинар','seminar','FORMAT',NULL,6,'2026-11-26 19:30:41.096'),('01a21956-af63-7a55-9eda-65876478b7e1','01a21956-af48-7352-9b9f-7a2fef411914','Практикум','praktikum','FORMAT',NULL,1,'2026-11-26 19:30:41.123'),('01a21956-af82-7d5e-876a-9be53993cba9','01a21956-af48-7352-9b9f-7a2fef411914','Воркшоп','vorksop','FORMAT',NULL,2,'2026-11-26 19:30:41.154'),('01a21956-af9d-73c6-bd28-22d19aed4a6d','01a21956-af48-7352-9b9f-7a2fef411914','Консультация','konsultaciya','FORMAT',NULL,3,'2026-11-26 19:30:41.181'),('01a21956-afbd-7788-8216-ee91ebf69cbd',NULL,'Начальный','nacalnyi','LEVEL',NULL,7,'2026-11-26 19:30:41.213'),('01a21956-afd7-7605-b919-924451865c3e','01a21956-afbd-7788-8216-ee91ebf69cbd','Без опыта','bez-opyta','LEVEL',NULL,1,'2026-11-26 19:30:41.239'),('01a21956-aff7-75fc-a545-45bf4163643b','01a21956-afbd-7788-8216-ee91ebf69cbd','Для новичков','dlya-novickov','LEVEL',NULL,2,'2026-11-26 19:30:41.271'),('01a21956-b012-76fa-97e3-c60ddf43c533','01a21956-afbd-7788-8216-ee91ebf69cbd','Первый курс','pervyi-kurs','LEVEL',NULL,3,'2026-11-26 19:30:41.298'),('01a21956-b031-7247-a0ca-418317b7e76a',NULL,'Средний','srednii','LEVEL',NULL,8,'2026-11-26 19:30:41.329'),('01a21956-b04c-72f1-a928-240c2d5f6d6c','01a21956-b031-7247-a0ca-418317b7e76a','С базой','s-bazoi','LEVEL',NULL,1,'2026-11-26 19:30:41.356'),('01a21956-b06b-7289-965c-c271186245ee','01a21956-b031-7247-a0ca-418317b7e76a','Для практикующих','dlya-praktikuyushhix','LEVEL',NULL,2,'2026-11-26 19:30:41.387'),('01a21956-b086-7aae-a58e-3236a99f1dcf','01a21956-b031-7247-a0ca-418317b7e76a','Второй курс','vtoroi-kurs','LEVEL',NULL,3,'2026-11-26 19:30:41.414'),('01a21956-b0a6-7607-8997-a25ddd25583a',NULL,'Продвинутый','prodvinutyi','LEVEL',NULL,9,'2026-11-26 19:30:41.446'),('01a21956-b0c1-7e7c-ac09-d5b495f4419e','01a21956-b0a6-7607-8997-a25ddd25583a','Экспертный','ekspertnyi','LEVEL',NULL,1,'2026-11-26 19:30:41.473'),('01a21956-b0e0-7afe-ab8c-bb47f48a1b30','01a21956-b0a6-7607-8997-a25ddd25583a','Для профи','dlya-profi','LEVEL',NULL,2,'2026-11-26 19:30:41.504'),('01a21956-b12d-783a-9aca-b90ddfca5d40','01a21956-b0a6-7607-8997-a25ddd25583a','Карьерный','karernyi','LEVEL',NULL,3,'2026-11-26 19:30:41.581');
/*!40000 ALTER TABLE `categories` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `category_course`
--

DROP TABLE IF EXISTS `category_course`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `category_course` (
  `course_id` char(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `category_id` char(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  PRIMARY KEY (`course_id`,`category_id`),
  KEY `category_course_category_id_foreign` (`category_id`),
  CONSTRAINT `category_course_category_id_foreign` FOREIGN KEY (`category_id`) REFERENCES `categories` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `category_course_course_id_foreign` FOREIGN KEY (`course_id`) REFERENCES `courses` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `category_course`
--

LOCK TABLES `category_course` WRITE;
/*!40000 ALTER TABLE `category_course` DISABLE KEYS */;
INSERT INTO `category_course` VALUES ('01a17ecd-7e34-79e8-97ea-aa7c04cc0998','01a21956-abd5-75f1-86d1-7cfaf3c1c3f0'),('01a17ecd-88a7-7a05-80f5-52a7d80c68ad','01a21956-abd5-75f1-86d1-7cfaf3c1c3f0'),('01a17ecd-89e8-7400-bd83-4d491739130e','01a21956-abd5-75f1-86d1-7cfaf3c1c3f0'),('01a17ecd-8685-75bd-812c-3157919d98f3','01a21956-ac64-742d-b016-732594957ac9'),('01a17ecd-8bb2-7f12-81cb-ac0b8179f66c','01a21956-ac64-742d-b016-732594957ac9'),('01a17ecd-8ac6-75ce-818b-6190785945c5','01a21956-ac84-744e-b561-ef4673da9b91'),('01a17ecd-87d8-7a4a-bcb0-beb66ddede9e','01a21956-acf8-7d50-8641-63900516e001'),('01a17ecd-8c93-770b-a5fc-e7d9aab76602','01a21956-ada7-78bc-934e-04040484537a'),('01a17ecd-7e34-79e8-97ea-aa7c04cc0998','01a21956-ae99-7530-a46c-cbf118bfc2fa'),('01a17ecd-8685-75bd-812c-3157919d98f3','01a21956-ae99-7530-a46c-cbf118bfc2fa'),('01a17ecd-87d8-7a4a-bcb0-beb66ddede9e','01a21956-ae99-7530-a46c-cbf118bfc2fa'),('01a17ecd-88a7-7a05-80f5-52a7d80c68ad','01a21956-ae99-7530-a46c-cbf118bfc2fa'),('01a17ecd-89e8-7400-bd83-4d491739130e','01a21956-ae99-7530-a46c-cbf118bfc2fa'),('01a17ecd-8ac6-75ce-818b-6190785945c5','01a21956-ae99-7530-a46c-cbf118bfc2fa'),('01a17ecd-8bb2-7f12-81cb-ac0b8179f66c','01a21956-ae99-7530-a46c-cbf118bfc2fa'),('01a17ecd-8c93-770b-a5fc-e7d9aab76602','01a21956-ae99-7530-a46c-cbf118bfc2fa'),('01a17ecd-7e34-79e8-97ea-aa7c04cc0998','01a21956-b04c-72f1-a928-240c2d5f6d6c'),('01a17ecd-8685-75bd-812c-3157919d98f3','01a21956-b04c-72f1-a928-240c2d5f6d6c'),('01a17ecd-87d8-7a4a-bcb0-beb66ddede9e','01a21956-b04c-72f1-a928-240c2d5f6d6c'),('01a17ecd-88a7-7a05-80f5-52a7d80c68ad','01a21956-b04c-72f1-a928-240c2d5f6d6c'),('01a17ecd-89e8-7400-bd83-4d491739130e','01a21956-b04c-72f1-a928-240c2d5f6d6c'),('01a17ecd-8ac6-75ce-818b-6190785945c5','01a21956-b04c-72f1-a928-240c2d5f6d6c'),('01a17ecd-8bb2-7f12-81cb-ac0b8179f66c','01a21956-b04c-72f1-a928-240c2d5f6d6c'),('01a17ecd-8c93-770b-a5fc-e7d9aab76602','01a21956-b04c-72f1-a928-240c2d5f6d6c');
/*!40000 ALTER TABLE `category_course` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `certificates`
--

DROP TABLE IF EXISTS `certificates`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `certificates` (
  `id` char(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `user_id` char(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `course_id` char(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `certificate_code` varchar(64) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL,
  `issued_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `pdf_s3_url` varchar(512) COLLATE utf8mb4_unicode_ci NOT NULL,
  `student_name` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `course_title` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `certificates_certificate_code_key` (`certificate_code`),
  UNIQUE KEY `certificates_user_id_course_id_key` (`user_id`,`course_id`),
  KEY `certificates_course_id_foreign` (`course_id`),
  KEY `certificates_user_issued_idx` (`user_id`,`issued_at`),
  CONSTRAINT `certificates_course_id_foreign` FOREIGN KEY (`course_id`) REFERENCES `courses` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `certificates_user_id_foreign` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `certificates`
--

LOCK TABLES `certificates` WRITE;
/*!40000 ALTER TABLE `certificates` DISABLE KEYS */;
/*!40000 ALTER TABLE `certificates` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `course_applications`
--

DROP TABLE IF EXISTS `course_applications`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `course_applications` (
  `id` char(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `name` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `email` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `phone` varchar(40) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `course_id` char(36) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `message` text COLLATE utf8mb4_unicode_ci,
  `status` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'NEW',
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  KEY `course_applications_status_created_at_idx` (`status`,`created_at`),
  KEY `course_applications_email_course_idx` (`email`,`course_id`),
  KEY `course_applications_course_id_foreign` (`course_id`),
  CONSTRAINT `course_applications_course_id_foreign` FOREIGN KEY (`course_id`) REFERENCES `courses` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `course_applications`
--

LOCK TABLES `course_applications` WRITE;
/*!40000 ALTER TABLE `course_applications` DISABLE KEYS */;
/*!40000 ALTER TABLE `course_applications` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `courses`
--

DROP TABLE IF EXISTS `courses`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `courses` (
  `id` char(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `title` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` mediumtext COLLATE utf8mb4_unicode_ci,
  `teacher_id` char(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `track` int(11) NOT NULL DEFAULT '0',
  PRIMARY KEY (`id`),
  KEY `courses_teacher_id_foreign` (`teacher_id`),
  CONSTRAINT `courses_teacher_id_foreign` FOREIGN KEY (`teacher_id`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `courses`
--

LOCK TABLES `courses` WRITE;
/*!40000 ALTER TABLE `courses` DISABLE KEYS */;
INSERT INTO `courses` VALUES ('01a17ecd-7e34-79e8-97ea-aa7c04cc0998','Основы веб-разработки','React, TypeScript и современный фронтенд для студентов 18–35 лет.','01a17ecd-7b5b-71be-a97b-9d1c8278e25f','2026-10-27 19:19:18.836',0),('01a17ecd-8685-75bd-812c-3157919d98f3','Python для начинающих','Первый язык программирования: переменные, условия, циклы, функции и работа с файлами на практических заданиях.','01a17ecd-7b5b-71be-a97b-9d1c8278e25f','2026-10-27 19:19:20.965',0),('01a17ecd-87d8-7a4a-bcb0-beb66ddede9e','UI/UX-дизайн: основы','Композиция, цвет, типографика и первые прототипы: как сделать интерфейс понятным и красивым.','01a17ecd-84d0-7750-81ec-65a140f6b260','2026-10-27 19:19:21.304',1),('01a17ecd-88a7-7a05-80f5-52a7d80c68ad','JavaScript и React','Современный JavaScript и React: компоненты, props, состояние и хуки на практике.','01a17ecd-853f-77fc-9825-f333655cbb4b','2026-10-27 19:19:21.511',0),('01a17ecd-89e8-7400-bd83-4d491739130e','HTML и CSS с нуля','Вёрстка страниц с нуля: семантическая разметка, Flexbox, Grid и адаптивность под любые экраны.','01a17ecd-853f-77fc-9825-f333655cbb4b','2026-10-27 19:19:21.832',0),('01a17ecd-8ac6-75ce-818b-6190785945c5','SQL и базы данных','Реляционные базы данных и язык SQL: выборки, фильтры, соединения таблиц, группировка и агрегаты.','01a17ecd-855e-7c39-a3ca-ae75996b62c2','2026-10-27 19:19:22.054',0),('01a17ecd-8bb2-7f12-81cb-ac0b8179f66c','Git и командная работа','Контроль версий и командный процесс: коммиты, ветки, слияния, pull request и ревью кода.','01a17ecd-853f-77fc-9825-f333655cbb4b','2026-10-27 19:19:22.290',0),('01a17ecd-8c93-770b-a5fc-e7d9aab76602','Figma: прототипы и анимации','Auto layout, компоненты с вариантами и интерактивные прототипы со Smart animate.','01a17ecd-84d0-7750-81ec-65a140f6b260','2026-10-27 19:19:22.515',1);
/*!40000 ALTER TABLE `courses` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `enrollments`
--

DROP TABLE IF EXISTS `enrollments`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `enrollments` (
  `id` char(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `user_id` char(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `course_id` char(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `progress` int(11) NOT NULL DEFAULT '0',
  `completed` tinyint(1) NOT NULL DEFAULT '0',
  `enrolled_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `enrollments_user_id_course_id_key` (`user_id`,`course_id`),
  KEY `enrollments_course_completed_idx` (`course_id`,`completed`),
  CONSTRAINT `enrollments_course_id_foreign` FOREIGN KEY (`course_id`) REFERENCES `courses` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `enrollments_user_id_foreign` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `enrollments`
--

LOCK TABLES `enrollments` WRITE;
/*!40000 ALTER TABLE `enrollments` DISABLE KEYS */;
INSERT INTO `enrollments` VALUES ('01a17ecd-817d-79f7-ac17-fa7eef33fbdd','01a17ecd-7c01-7f8f-be6e-16d40964911e','01a17ecd-7e34-79e8-97ea-aa7c04cc0998',0,0,'2026-10-27 19:19:19.677'),('01a17ecd-a203-7230-9d74-0552eb5702fc','01a17ecd-7c01-7f8f-be6e-16d40964911e','01a17ecd-8685-75bd-812c-3157919d98f3',75,0,'2026-10-27 19:19:28.003'),('01a17ecd-a2b5-70f4-b226-179d8ff1b0e8','01a17ecd-7c01-7f8f-be6e-16d40964911e','01a17ecd-87d8-7a4a-bcb0-beb66ddede9e',67,0,'2026-10-27 19:19:28.181'),('01a17ecd-a33a-74bf-8ed8-68c59162af24','01a17ecd-7c01-7f8f-be6e-16d40964911e','01a17ecd-88a7-7a05-80f5-52a7d80c68ad',33,0,'2026-10-27 19:19:28.314'),('01a17ecd-a37d-7995-b363-4a20ff20eec2','01a17ecd-7c01-7f8f-be6e-16d40964911e','01a17ecd-89e8-7400-bd83-4d491739130e',100,1,'2026-10-27 19:19:28.381'),('01a17ecd-a402-77d0-b50b-39ca3ae2f00a','01a17ecd-8583-7b3a-b9eb-e484594900c9','01a17ecd-8685-75bd-812c-3157919d98f3',75,0,'2026-10-27 19:19:28.515'),('01a17ecd-a4e9-771f-90a9-061d3311c5bd','01a17ecd-8583-7b3a-b9eb-e484594900c9','01a17ecd-87d8-7a4a-bcb0-beb66ddede9e',67,0,'2026-10-27 19:19:28.745'),('01a17ecd-a56b-7208-abae-f70b9d27232e','01a17ecd-8583-7b3a-b9eb-e484594900c9','01a17ecd-88a7-7a05-80f5-52a7d80c68ad',33,0,'2026-10-27 19:19:28.875'),('01a17ecd-a65a-7ede-80ee-3904f532104f','01a17ecd-8583-7b3a-b9eb-e484594900c9','01a17ecd-89e8-7400-bd83-4d491739130e',100,1,'2026-10-27 19:19:29.114'),('01a17ecd-a797-7e4b-97b9-d735acf14408','01a17ecd-85a0-75a8-8920-670ee2d157c8','01a17ecd-8685-75bd-812c-3157919d98f3',50,0,'2026-10-27 19:19:29.431'),('01a17ecd-a8c4-737d-a523-18b0877ae5f5','01a17ecd-85a0-75a8-8920-670ee2d157c8','01a17ecd-88a7-7a05-80f5-52a7d80c68ad',33,0,'2026-10-27 19:19:29.732'),('01a17ecd-a931-750d-890e-2a0940c1d4c3','01a17ecd-85a0-75a8-8920-670ee2d157c8','01a17ecd-8ac6-75ce-818b-6190785945c5',25,0,'2026-10-27 19:19:29.841'),('01a17ecd-a996-7d92-8154-1380ee4b67fb','01a17ecd-85c5-712b-a049-52f2a41391e7','01a17ecd-8685-75bd-812c-3157919d98f3',100,1,'2026-10-27 19:19:29.942'),('01a17ecd-aa48-7a82-b6e3-7988d60d87d3','01a17ecd-85c5-712b-a049-52f2a41391e7','01a17ecd-89e8-7400-bd83-4d491739130e',67,0,'2026-10-27 19:19:30.120'),('01a17ecd-aaae-7993-af4f-a25400015312','01a17ecd-85c5-712b-a049-52f2a41391e7','01a17ecd-8bb2-7f12-81cb-ac0b8179f66c',67,0,'2026-10-27 19:19:30.222'),('01a17ecd-ab10-71cc-97f6-9b8e32eaa97a','01a17ecd-85c5-712b-a049-52f2a41391e7','01a17ecd-8ac6-75ce-818b-6190785945c5',50,0,'2026-10-27 19:19:30.320'),('01a17ecd-ab76-798a-b6c4-2d9b1bde9638','01a17ecd-85e3-7a46-9e36-19f92d49b703','01a17ecd-8685-75bd-812c-3157919d98f3',25,0,'2026-10-27 19:19:30.422'),('01a17ecd-abd2-74b8-9c56-3e95b50df4ab','01a17ecd-85e3-7a46-9e36-19f92d49b703','01a17ecd-87d8-7a4a-bcb0-beb66ddede9e',33,0,'2026-10-27 19:19:30.514'),('01a17ecd-ac15-7d49-8e81-c0efe06b6f13','01a17ecd-8608-7b04-a206-79170aedfcc0','01a17ecd-8685-75bd-812c-3157919d98f3',100,1,'2026-10-27 19:19:30.581'),('01a17ecd-acb9-7b04-99dc-a663aa0ad17b','01a17ecd-8608-7b04-a206-79170aedfcc0','01a17ecd-88a7-7a05-80f5-52a7d80c68ad',100,1,'2026-10-27 19:19:30.745'),('01a17ecd-ad3e-7c15-a158-c764bd9255de','01a17ecd-8608-7b04-a206-79170aedfcc0','01a17ecd-87d8-7a4a-bcb0-beb66ddede9e',100,1,'2026-10-27 19:19:30.878'),('01a17ecd-adc3-7129-a06b-bd3ee97e2e0e','01a17ecd-8608-7b04-a206-79170aedfcc0','01a17ecd-89e8-7400-bd83-4d491739130e',100,1,'2026-10-27 19:19:31.012'),('01a17ecd-ae49-7ff5-b224-03d125812137','01a17ecd-8608-7b04-a206-79170aedfcc0','01a17ecd-8ac6-75ce-818b-6190785945c5',100,1,'2026-10-27 19:19:31.145'),('01a17ecd-af67-757d-b5c2-263440ef00b1','01a17ecd-8608-7b04-a206-79170aedfcc0','01a17ecd-8bb2-7f12-81cb-ac0b8179f66c',100,1,'2026-10-27 19:19:31.431'),('01a17ecd-afec-79f0-933e-0b8cee01a17e','01a17ecd-8626-763c-9a43-80d46ed4555c','01a17ecd-87d8-7a4a-bcb0-beb66ddede9e',100,1,'2026-10-27 19:19:31.564'),('01a17ecd-b071-70d2-8bc2-07ceac4c6f84','01a17ecd-8626-763c-9a43-80d46ed4555c','01a17ecd-8c93-770b-a5fc-e7d9aab76602',67,0,'2026-10-27 19:19:31.698'),('01a17ecd-b0d3-7e8f-8016-1ebef61b5821','01a17ecd-8626-763c-9a43-80d46ed4555c','01a17ecd-89e8-7400-bd83-4d491739130e',67,0,'2026-10-27 19:19:31.795'),('01a17ecd-b139-7b7e-9506-74fe188f57bb','01a17ecd-8660-7c11-a02e-b3a1524d338a','01a17ecd-8ac6-75ce-818b-6190785945c5',75,0,'2026-10-27 19:19:31.897'),('01a17ecd-b1bf-7aed-b6f4-54b6e7b2b0c6','01a17ecd-8660-7c11-a02e-b3a1524d338a','01a17ecd-8bb2-7f12-81cb-ac0b8179f66c',33,0,'2026-10-27 19:19:32.031'),('01a17ecd-b201-72fd-8f44-3df951d6451c','01a17ecd-8660-7c11-a02e-b3a1524d338a','01a17ecd-88a7-7a05-80f5-52a7d80c68ad',67,0,'2026-10-27 19:19:32.097'),('01a17ecd-b263-7e30-9fcd-f2dd072ff5cb','01a17ecd-8583-7b3a-b9eb-e484594900c9','01a17ecd-7e34-79e8-97ea-aa7c04cc0998',0,0,'2026-10-27 19:19:32.195'),('01a17ecd-b287-7b88-861e-7d1838f5e456','01a17ecd-85a0-75a8-8920-670ee2d157c8','01a17ecd-7e34-79e8-97ea-aa7c04cc0998',0,0,'2026-10-27 19:19:32.231'),('01a17ecd-b2a6-740f-9687-e93d1c1c3115','01a17ecd-85c5-712b-a049-52f2a41391e7','01a17ecd-7e34-79e8-97ea-aa7c04cc0998',0,0,'2026-10-27 19:19:32.262'),('01a17ecd-b2c9-700f-8aeb-8ba2db6e306c','01a17ecd-85e3-7a46-9e36-19f92d49b703','01a17ecd-7e34-79e8-97ea-aa7c04cc0998',0,0,'2026-10-27 19:19:32.297'),('01a191c2-f871-7637-8fd9-66d44e87961a','01a191c2-bdbd-7029-87b7-4c3158f8e7df','01a17ecd-8c93-770b-a5fc-e7d9aab76602',0,0,'2026-10-31 11:40:36.337'),('01a197fc-0bc4-7d6f-9560-ec8051a120e3','01a17ecd-7c01-7f8f-be6e-16d40964911e','01a17ecd-8c93-770b-a5fc-e7d9aab76602',0,0,'2026-11-01 16:40:40.132');
/*!40000 ALTER TABLE `enrollments` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `event_rsvps`
--

DROP TABLE IF EXISTS `event_rsvps`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `event_rsvps` (
  `id` char(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `event_id` char(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `user_id` char(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `event_rsvps_event_id_user_id_key` (`event_id`,`user_id`),
  KEY `event_rsvps_user_id_foreign` (`user_id`),
  CONSTRAINT `event_rsvps_event_id_foreign` FOREIGN KEY (`event_id`) REFERENCES `events` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `event_rsvps_user_id_foreign` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `event_rsvps`
--

LOCK TABLES `event_rsvps` WRITE;
/*!40000 ALTER TABLE `event_rsvps` DISABLE KEYS */;
INSERT INTO `event_rsvps` VALUES ('01a17ecd-ba2f-72b8-8217-9550efe67217','01a17ecd-7c51-7015-a67d-c006bb68bbd4','01a17ecd-7c01-7f8f-be6e-16d40964911e','2026-10-27 19:19:34.191'),('01a17ecd-bb91-7d05-a215-51b762b95e26','01a17ecd-7c51-7015-a67d-c006bb68bbd4','01a17ecd-8583-7b3a-b9eb-e484594900c9','2026-10-27 19:19:34.545'),('01a17ecd-bbf7-78ea-997f-1b77f4e0ea10','01a17ecd-7c7e-7c74-8183-e597f1b34234','01a17ecd-8583-7b3a-b9eb-e484594900c9','2026-10-27 19:19:34.647'),('01a17ecd-bc3a-74ad-8e5d-feafc153e6e6','01a17ecd-7c51-7015-a67d-c006bb68bbd4','01a17ecd-85a0-75a8-8920-670ee2d157c8','2026-10-27 19:19:34.714'),('01a17ecd-bc59-7688-bae8-c52fa02871be','01a17ecd-7c7e-7c74-8183-e597f1b34234','01a17ecd-85a0-75a8-8920-670ee2d157c8','2026-10-27 19:19:34.745'),('01a17ecd-bc7d-7d49-8d33-322c0e66c900','01a17ecd-7c9b-718f-8a2e-b91ba68bce48','01a17ecd-85a0-75a8-8920-670ee2d157c8','2026-10-27 19:19:34.781'),('01a17ecd-bd45-779b-9e87-8aa2b4fea80d','01a17ecd-7c51-7015-a67d-c006bb68bbd4','01a17ecd-85c5-712b-a049-52f2a41391e7','2026-10-27 19:19:34.981'),('01a17ecd-bd64-7fa6-9ac1-106dcd952eec','01a17ecd-7c51-7015-a67d-c006bb68bbd4','01a17ecd-85e3-7a46-9e36-19f92d49b703','2026-10-27 19:19:35.012'),('01a17ecd-bd88-70ea-9205-6e544e9d9b41','01a17ecd-7c7e-7c74-8183-e597f1b34234','01a17ecd-85e3-7a46-9e36-19f92d49b703','2026-10-27 19:19:35.048'),('01a17ecd-bf3f-7352-9bf8-2e96c1badc0f','01a17ecd-7c51-7015-a67d-c006bb68bbd4','01a17ecd-8608-7b04-a206-79170aedfcc0','2026-10-27 19:19:35.487'),('01a17ecd-bf79-7388-91c7-307f7fae3471','01a17ecd-7c7e-7c74-8183-e597f1b34234','01a17ecd-8608-7b04-a206-79170aedfcc0','2026-10-27 19:19:35.545'),('01a17ecd-bf9d-7c3b-82d2-7a5645fcef0d','01a17ecd-7c9b-718f-8a2e-b91ba68bce48','01a17ecd-8608-7b04-a206-79170aedfcc0','2026-10-27 19:19:35.581'),('01a17ecd-c12d-73bf-9ab0-0ef08e9649b1','01a17ecd-7c51-7015-a67d-c006bb68bbd4','01a17ecd-8626-763c-9a43-80d46ed4555c','2026-10-27 19:19:35.981'),('01a17ecd-c261-7115-8e44-f5d7a694ef11','01a17ecd-7c51-7015-a67d-c006bb68bbd4','01a17ecd-8660-7c11-a02e-b3a1524d338a','2026-10-27 19:19:36.289'),('01a17ecd-c280-7ed1-a483-c6935fd41e47','01a17ecd-7c7e-7c74-8183-e597f1b34234','01a17ecd-8660-7c11-a02e-b3a1524d338a','2026-10-27 19:19:36.320'),('01a1a709-ab3a-7e27-b1e0-68d6345f4e21','01a17ecd-7cde-7b55-9fb0-33bf6fad7449','01a17ecd-7c01-7f8f-be6e-16d40964911e','2026-11-04 14:49:51.163');
/*!40000 ALTER TABLE `event_rsvps` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `events`
--

DROP TABLE IF EXISTS `events`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `events` (
  `id` char(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `title` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `kind` varchar(40) COLLATE utf8mb4_unicode_ci NOT NULL,
  `start_at` datetime(3) NOT NULL,
  `place` varchar(60) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'Вебинар',
  `capacity` int(11) NOT NULL DEFAULT '0',
  `seed_count` int(11) NOT NULL DEFAULT '0',
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  KEY `events_start_at_idx` (`start_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `events`
--

LOCK TABLES `events` WRITE;
/*!40000 ALTER TABLE `events` DISABLE KEYS */;
INSERT INTO `events` VALUES ('01a17ecd-7c51-7015-a67d-c006bb68bbd4','Лайвкодинг: лендинг за час','лайвкодинг','2026-10-28 12:00:00.000','Вебинар',80,41,'2026-10-27 19:19:18.353'),('01a17ecd-7c7e-7c74-8183-e597f1b34234','Хакатон: интерфейс за 4 часа','хакатон','2026-10-30 08:00:00.000','Онлайн и офис',60,34,'2026-10-27 19:19:18.398'),('01a17ecd-7c9b-718f-8a2e-b91ba68bce48','Мастер-класс: анимации в Figma','мастер-класс','2026-11-02 15:30:00.000','Вебинар',120,71,'2026-10-27 19:19:18.427'),('01a17ecd-7cde-7b55-9fb0-33bf6fad7449','Карьерный день: резюме и портфолио','карьера','2026-11-07 09:00:00.000','Вебинар',200,102,'2026-10-27 19:19:18.494'),('01a17ecd-7d4a-7e38-9fed-b7b1b852f2c2','Открытая лекция: ИИ в разработке','лекция','2026-11-13 16:00:00.000','Вебинар',500,188,'2026-10-27 19:19:18.602'),('01a17ecd-7d80-7c1c-8a9b-694661b0848b','Дедлайн итоговых проектов','дедлайн','2026-11-20 20:59:00.000','Платформа',0,0,'2026-10-27 19:19:18.656');
/*!40000 ALTER TABLE `events` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `failed_jobs`
--

DROP TABLE IF EXISTS `failed_jobs`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `failed_jobs` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `uuid` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `connection` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `queue` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `payload` longtext COLLATE utf8mb4_unicode_ci NOT NULL,
  `exception` longtext COLLATE utf8mb4_unicode_ci NOT NULL,
  `failed_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `failed_jobs_uuid_unique` (`uuid`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `failed_jobs`
--

LOCK TABLES `failed_jobs` WRITE;
/*!40000 ALTER TABLE `failed_jobs` DISABLE KEYS */;
/*!40000 ALTER TABLE `failed_jobs` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `forum_posts`
--

DROP TABLE IF EXISTS `forum_posts`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `forum_posts` (
  `id` char(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `thread_id` char(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `author_id` char(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `content` mediumtext COLLATE utf8mb4_unicode_ci NOT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  KEY `forum_posts_author_id_foreign` (`author_id`),
  KEY `forum_posts_thread_id_foreign` (`thread_id`),
  CONSTRAINT `forum_posts_author_id_foreign` FOREIGN KEY (`author_id`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `forum_posts_thread_id_foreign` FOREIGN KEY (`thread_id`) REFERENCES `forum_threads` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `forum_posts`
--

LOCK TABLES `forum_posts` WRITE;
/*!40000 ALTER TABLE `forum_posts` DISABLE KEYS */;
INSERT INTO `forum_posts` VALUES ('01a17ecd-8398-7ff4-a961-f22d1d7dcde2','01a17ecd-836f-7f49-af62-d6b51a5faa19','01a17ecd-7b5b-71be-a97b-9d1c8278e25f','Начните с MDN и затем соберите макет личного кабинета.','2026-10-27 19:19:20.216'),('01a17ecd-9dd8-7f23-ae4d-b6f549046aa8','01a17ecd-9dba-75d6-9525-e93be5c54efa','01a17ecd-7b5b-71be-a97b-9d1c8278e25f','В Python отступ входит в синтаксис. Проверьте, что в блоке только пробелы или только табы, лучше четыре пробела.','2026-10-27 18:19:26.936'),('01a17ecd-9f0c-7617-a6f4-f24e3a9f18fe','01a17ecd-9eee-704b-afd9-4572df03a673','01a17ecd-853f-77fc-9825-f333655cbb4b','Скорее всего, в зависимостях объект, который создаётся заново на каждом рендере. Вынесите его за компонент или оберните в useMemo.','2026-10-27 18:19:27.244'),('01a17ecd-9f7c-7150-b9dc-504093240e5b','01a17ecd-9f4a-7572-b464-756f546abe1a','01a17ecd-853f-77fc-9825-f333655cbb4b','Для сетки карточек удобнее Grid: колонки задаются одной строкой, а gap даёт ровные отступы. Flexbox лучше для одной строки или колонки.','2026-10-27 17:19:27.356'),('01a17ecd-9f9a-7b21-8d9d-bb6b62b66812','01a17ecd-9f4a-7572-b464-756f546abe1a','01a17ecd-8608-7b04-a206-79170aedfcc0','Можно взять repeat(auto-fill, minmax(240px, 1fr)): колонки подстроятся под ширину сами.','2026-10-27 18:19:27.386'),('01a17ecd-a01f-7ae3-a84d-a749e7b84cde','01a17ecd-9fdd-7863-8501-bf2a1a6b8dad','01a17ecd-84d0-7750-81ec-65a140f6b260','Начните с одного основного цвета и нейтральной шкалы серых, затем добавьте семантические цвета. Проверьте контраст в практике «Контраст».','2026-10-27 18:19:27.519'),('01a17ecd-a0a5-7fa7-8ea0-154f6814cf70','01a17ecd-a062-7fbe-bb29-d58390fc19eb','01a17ecd-855e-7c39-a3ca-ae75996b62c2','INNER JOIN оставляет только совпадения. LEFT JOIN сохраняет все строки левой таблицы, а пустые значения справа заполняет NULL.','2026-10-27 18:19:27.653'),('01a17ecd-a12a-7f2e-b3b3-35d368a6000a','01a17ecd-a0e8-7735-8ad6-1bcb0d7b201b','01a17ecd-853f-77fc-9825-f333655cbb4b','Договоритесь внутри команды. Merge безопаснее и сохраняет историю, rebase делает её линейной, но его нельзя применять к общим веткам.','2026-10-27 18:19:27.786'),('01a17ecd-a17d-78e7-b9ea-d29b43af739c','01a17ecd-a15f-7a52-a25d-5c6851cc795f','01a17ecd-84d0-7750-81ec-65a140f6b260','Три небольших проекта лучше десяти сырых. Для каждого опишите задачу, ваше решение и результат.','2026-10-27 17:19:27.869'),('01a17ecd-a1a2-785b-82c5-7c9c30d4e12f','01a17ecd-a15f-7a52-a25d-5c6851cc795f','01a17ecd-7b5b-71be-a97b-9d1c8278e25f','И добавьте ссылки на репозиторий и живую версию, это сильно помогает на собеседовании.','2026-10-27 18:19:27.906'),('01a17ecd-a1e5-7f49-9cfd-7bffe73f4e13','01a17ecd-a1c0-7fb3-90c1-309685b00118','01a17ecd-8626-763c-9a43-80d46ed4555c','Соберите команду заранее, выберите стек, который знаете, и потренируйтесь собирать прототип за четыре часа. Лайвкодинг в субботу как раз для этого.','2026-10-27 18:19:27.972');
/*!40000 ALTER TABLE `forum_posts` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `forum_threads`
--

DROP TABLE IF EXISTS `forum_threads`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `forum_threads` (
  `id` char(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `course_id` char(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `author_id` char(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `title` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `is_resolved` tinyint(1) NOT NULL DEFAULT '0',
  PRIMARY KEY (`id`),
  KEY `forum_threads_author_id_foreign` (`author_id`),
  KEY `forum_threads_course_id_foreign` (`course_id`),
  CONSTRAINT `forum_threads_author_id_foreign` FOREIGN KEY (`author_id`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `forum_threads_course_id_foreign` FOREIGN KEY (`course_id`) REFERENCES `courses` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `forum_threads`
--

LOCK TABLES `forum_threads` WRITE;
/*!40000 ALTER TABLE `forum_threads` DISABLE KEYS */;
INSERT INTO `forum_threads` VALUES ('01a17ecd-836f-7f49-af62-d6b51a5faa19','01a17ecd-7e34-79e8-97ea-aa7c04cc0998','01a17ecd-7c01-7f8f-be6e-16d40964911e','Как лучше учить Grid?','2026-10-27 19:19:20.175',0),('01a17ecd-9dba-75d6-9525-e93be5c54efa','01a17ecd-8685-75bd-812c-3157919d98f3','01a17ecd-85c5-712b-a049-52f2a41391e7','IndentationError: unexpected indent, что это?','2026-10-27 19:19:26.906',1),('01a17ecd-9eee-704b-afd9-4572df03a673','01a17ecd-88a7-7a05-80f5-52a7d80c68ad','01a17ecd-85a0-75a8-8920-670ee2d157c8','useEffect запускается бесконечно, помогите','2026-10-27 19:19:27.214',1),('01a17ecd-9f4a-7572-b464-756f546abe1a','01a17ecd-89e8-7400-bd83-4d491739130e','01a17ecd-8626-763c-9a43-80d46ed4555c','Grid или Flexbox для карточек товаров?','2026-10-27 19:19:27.306',0),('01a17ecd-9fdd-7863-8501-bf2a1a6b8dad','01a17ecd-87d8-7a4a-bcb0-beb66ddede9e','01a17ecd-85e3-7a46-9e36-19f92d49b703','Как выбрать цвета для проекта, если нет бренда?','2026-10-27 19:19:27.453',0),('01a17ecd-a062-7fbe-bb29-d58390fc19eb','01a17ecd-8ac6-75ce-818b-6190785945c5','01a17ecd-8660-7c11-a02e-b3a1524d338a','Чем отличается INNER JOIN от LEFT JOIN?','2026-10-27 19:19:27.586',1),('01a17ecd-a0e8-7735-8ad6-1bcb0d7b201b','01a17ecd-8bb2-7f12-81cb-ac0b8179f66c','01a17ecd-8608-7b04-a206-79170aedfcc0','Merge или rebase: что использовать в команде?','2026-10-27 19:19:27.720',0),('01a17ecd-a15f-7a52-a25d-5c6851cc795f','01a17ecd-7e34-79e8-97ea-aa7c04cc0998','01a17ecd-85c5-712b-a049-52f2a41391e7','С чего начать портфолио новичку?','2026-10-27 19:19:27.839',0),('01a17ecd-a1c0-7fb3-90c1-309685b00118','01a17ecd-7e34-79e8-97ea-aa7c04cc0998','01a17ecd-85a0-75a8-8920-670ee2d157c8','Как подготовиться к хакатону за неделю?','2026-10-27 19:19:27.936',0);
/*!40000 ALTER TABLE `forum_threads` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `job_batches`
--

DROP TABLE IF EXISTS `job_batches`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `job_batches` (
  `id` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `name` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `total_jobs` int(11) NOT NULL,
  `pending_jobs` int(11) NOT NULL,
  `failed_jobs` int(11) NOT NULL,
  `failed_job_ids` longtext COLLATE utf8mb4_unicode_ci NOT NULL,
  `options` mediumtext COLLATE utf8mb4_unicode_ci,
  `cancelled_at` int(11) DEFAULT NULL,
  `created_at` int(11) NOT NULL,
  `finished_at` int(11) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `job_batches`
--

LOCK TABLES `job_batches` WRITE;
/*!40000 ALTER TABLE `job_batches` DISABLE KEYS */;
/*!40000 ALTER TABLE `job_batches` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `jobs`
--

DROP TABLE IF EXISTS `jobs`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `jobs` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `queue` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `payload` longtext COLLATE utf8mb4_unicode_ci NOT NULL,
  `attempts` tinyint(3) unsigned NOT NULL,
  `reserved_at` int(10) unsigned DEFAULT NULL,
  `available_at` int(10) unsigned NOT NULL,
  `created_at` int(10) unsigned NOT NULL,
  PRIMARY KEY (`id`),
  KEY `jobs_queue_index` (`queue`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `jobs`
--

LOCK TABLES `jobs` WRITE;
/*!40000 ALTER TABLE `jobs` DISABLE KEYS */;
/*!40000 ALTER TABLE `jobs` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `lab_completions`
--

DROP TABLE IF EXISTS `lab_completions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `lab_completions` (
  `id` char(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `task_id` char(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `user_id` char(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `completed_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `lab_completions_task_id_user_id_key` (`task_id`,`user_id`),
  KEY `lab_completions_user_id_foreign` (`user_id`),
  CONSTRAINT `lab_completions_task_id_foreign` FOREIGN KEY (`task_id`) REFERENCES `lab_tasks` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `lab_completions_user_id_foreign` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `lab_completions`
--

LOCK TABLES `lab_completions` WRITE;
/*!40000 ALTER TABLE `lab_completions` DISABLE KEYS */;
INSERT INTO `lab_completions` VALUES ('01a17ecd-ba08-7432-a9ae-9ace0fe5d037','01a17ecd-7db0-79df-a55b-8d1695118267','01a17ecd-7c01-7f8f-be6e-16d40964911e','2026-10-27 19:19:34.152'),('01a17ecd-baf3-77c0-8ba5-34bf5ab07db4','01a17ecd-7db0-79df-a55b-8d1695118267','01a17ecd-8583-7b3a-b9eb-e484594900c9','2026-10-27 19:19:34.387'),('01a17ecd-bb72-700c-bd8e-2eb34eea801e','01a17ecd-7dd4-7596-a433-b22bbd39642d','01a17ecd-8583-7b3a-b9eb-e484594900c9','2026-10-27 19:19:34.514'),('01a17ecd-bd02-73e5-b9c1-a37091b63da0','01a17ecd-7db0-79df-a55b-8d1695118267','01a17ecd-85c5-712b-a049-52f2a41391e7','2026-10-27 19:19:34.914'),('01a17ecd-bd21-740e-b93c-57b7a4e0c15f','01a17ecd-7e16-7ec9-aa09-1ec32281ee44','01a17ecd-85c5-712b-a049-52f2a41391e7','2026-10-27 19:19:34.945'),('01a17ecd-beb1-782e-a81e-f0dbf53a14e4','01a17ecd-7db0-79df-a55b-8d1695118267','01a17ecd-8608-7b04-a206-79170aedfcc0','2026-10-27 19:19:35.345'),('01a17ecd-bed5-7a46-ad5f-0fd8f5714db3','01a17ecd-7dd4-7596-a433-b22bbd39642d','01a17ecd-8608-7b04-a206-79170aedfcc0','2026-10-27 19:19:35.381'),('01a17ecd-bef4-762b-ad33-b2c7854edd48','01a17ecd-7df1-7801-bd68-65964a54803e','01a17ecd-8608-7b04-a206-79170aedfcc0','2026-10-27 19:19:35.412'),('01a17ecd-bf21-75a4-84c0-6f426b323903','01a17ecd-7e16-7ec9-aa09-1ec32281ee44','01a17ecd-8608-7b04-a206-79170aedfcc0','2026-10-27 19:19:35.457'),('01a17ecd-c0ea-7498-817e-7696b1ca6ac8','01a17ecd-7df1-7801-bd68-65964a54803e','01a17ecd-8626-763c-9a43-80d46ed4555c','2026-10-27 19:19:35.914'),('01a17ecd-c228-7114-9c5a-9632f190f845','01a17ecd-7dd4-7596-a433-b22bbd39642d','01a17ecd-8660-7c11-a02e-b3a1524d338a','2026-10-27 19:19:36.232'),('01a191c4-9653-7353-a360-289cb9d05a33','01a17ecd-7df1-7801-bd68-65964a54803e','01a17ecd-7af7-77f0-82d8-cde3cdabeefd','2026-10-31 11:42:22.291'),('01a191c4-ea0c-7c21-82c9-499107ddc6bd','01a17ecd-7db0-79df-a55b-8d1695118267','01a17ecd-7af7-77f0-82d8-cde3cdabeefd','2026-10-31 11:42:43.724'),('01a191c5-09ac-7376-92f2-4212000b0db6','01a17ecd-7dd4-7596-a433-b22bbd39642d','01a17ecd-7af7-77f0-82d8-cde3cdabeefd','2026-10-31 11:42:51.820'),('01a191c5-3dc5-74c5-be40-63013a558b91','01a17ecd-7e16-7ec9-aa09-1ec32281ee44','01a17ecd-7af7-77f0-82d8-cde3cdabeefd','2026-10-31 11:43:05.157'),('01a197fc-59f4-7236-97dc-0585ff2c49ea','01a17ecd-7dd4-7596-a433-b22bbd39642d','01a17ecd-7c01-7f8f-be6e-16d40964911e','2026-11-01 16:41:00.148'),('01a197fc-84b2-7898-b625-cb3d3b664bda','01a17ecd-7df1-7801-bd68-65964a54803e','01a17ecd-7c01-7f8f-be6e-16d40964911e','2026-11-01 16:41:11.090');
/*!40000 ALTER TABLE `lab_completions` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `lab_tasks`
--

DROP TABLE IF EXISTS `lab_tasks`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `lab_tasks` (
  `id` char(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `code` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL,
  `title` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `hint` mediumtext COLLATE utf8mb4_unicode_ci,
  `order_num` int(11) NOT NULL DEFAULT '1',
  `reward_xp` int(11) NOT NULL DEFAULT '25',
  PRIMARY KEY (`id`),
  UNIQUE KEY `lab_tasks_code_key` (`code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `lab_tasks`
--

LOCK TABLES `lab_tasks` WRITE;
/*!40000 ALTER TABLE `lab_tasks` DISABLE KEYS */;
INSERT INTO `lab_tasks` VALUES ('01a17ecd-7db0-79df-a55b-8d1695118267','pz','Соберите функцию в правильном порядке','def, тело, затем вызов',1,25),('01a17ecd-7dd4-7596-a433-b22bbd39642d','bg','Найдите строку с ошибкой','return внутри цикла',2,25),('01a17ecd-7df1-7801-bd68-65964a54803e','ct','Подберите контраст не ниже 4,5','Уровень AA по WCAG',3,25),('01a17ecd-7e16-7ec9-aa09-1ec32281ee44','mm','Найдите пары «структура — скобки»','list, dict, tuple',4,25);
/*!40000 ALTER TABLE `lab_tasks` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `lesson_notes`
--

DROP TABLE IF EXISTS `lesson_notes`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `lesson_notes` (
  `id` char(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `lesson_id` char(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `user_id` char(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `content` mediumtext COLLATE utf8mb4_unicode_ci NOT NULL,
  `updated_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `lesson_notes_lesson_id_user_id_key` (`lesson_id`,`user_id`),
  KEY `lesson_notes_user_id_foreign` (`user_id`),
  CONSTRAINT `lesson_notes_lesson_id_foreign` FOREIGN KEY (`lesson_id`) REFERENCES `lessons` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `lesson_notes_user_id_foreign` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `lesson_notes`
--

LOCK TABLES `lesson_notes` WRITE;
/*!40000 ALTER TABLE `lesson_notes` DISABLE KEYS */;
/*!40000 ALTER TABLE `lesson_notes` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `lesson_progress`
--

DROP TABLE IF EXISTS `lesson_progress`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `lesson_progress` (
  `id` char(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `user_id` char(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `lesson_id` char(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `completed` tinyint(1) NOT NULL DEFAULT '0',
  `updated_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `lesson_progress_user_id_lesson_id_key` (`user_id`,`lesson_id`),
  KEY `lesson_progress_lesson_id_foreign` (`lesson_id`),
  KEY `lesson_progress_user_completed_idx` (`user_id`,`completed`),
  CONSTRAINT `lesson_progress_lesson_id_foreign` FOREIGN KEY (`lesson_id`) REFERENCES `lessons` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `lesson_progress_user_id_foreign` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `lesson_progress`
--

LOCK TABLES `lesson_progress` WRITE;
/*!40000 ALTER TABLE `lesson_progress` DISABLE KEYS */;
INSERT INTO `lesson_progress` VALUES ('01a17ecd-a234-7948-a693-f002484f3329','01a17ecd-7c01-7f8f-be6e-16d40964911e','01a17ecd-86c6-795c-a467-2853bcb0506a',1,'2026-10-27 19:19:28.052'),('01a17ecd-a24e-7988-8e6d-538ca4c16f5d','01a17ecd-7c01-7f8f-be6e-16d40964911e','01a17ecd-86e4-7be1-9c47-9ed3b006449b',1,'2026-10-27 19:19:28.078'),('01a17ecd-a273-7141-9f9b-6bf4ed9e13f3','01a17ecd-7c01-7f8f-be6e-16d40964911e','01a17ecd-877a-75c0-a3b2-579f0d0a39e3',1,'2026-10-27 19:19:28.115'),('01a17ecd-a2f8-7b31-b51e-215531e6e609','01a17ecd-7c01-7f8f-be6e-16d40964911e','01a17ecd-8821-796b-b882-4f2090d783eb',1,'2026-10-27 19:19:28.248'),('01a17ecd-a316-790d-9910-8bbc39ba2950','01a17ecd-7c01-7f8f-be6e-16d40964911e','01a17ecd-8846-7b97-a945-a33410de3a88',1,'2026-10-27 19:19:28.278'),('01a17ecd-a359-70d7-8545-44a10a2b3abf','01a17ecd-7c01-7f8f-be6e-16d40964911e','01a17ecd-88e9-729b-8c21-9dfe83b02f3c',1,'2026-10-27 19:19:28.345'),('01a17ecd-a39b-737e-9b9b-bd25ff6d4f78','01a17ecd-7c01-7f8f-be6e-16d40964911e','01a17ecd-8a3f-754c-a58d-388f60259f21',1,'2026-10-27 19:19:28.411'),('01a17ecd-a3c0-72c3-bc50-bf6847dc7c8c','01a17ecd-7c01-7f8f-be6e-16d40964911e','01a17ecd-8a81-7e82-9b06-71a48f84d7e4',1,'2026-10-27 19:19:28.448'),('01a17ecd-a3de-7231-9747-6360dc1e8890','01a17ecd-7c01-7f8f-be6e-16d40964911e','01a17ecd-8aa6-7fa3-b6ad-da1650c84ec2',1,'2026-10-27 19:19:28.478'),('01a17ecd-a421-7556-bbba-936774a65ca9','01a17ecd-8583-7b3a-b9eb-e484594900c9','01a17ecd-86c6-795c-a467-2853bcb0506a',1,'2026-10-27 19:19:28.545'),('01a17ecd-a487-7224-9bd0-e0927520aa29','01a17ecd-8583-7b3a-b9eb-e484594900c9','01a17ecd-86e4-7be1-9c47-9ed3b006449b',1,'2026-10-27 19:19:28.648'),('01a17ecd-a4a6-73e1-88dc-25be2342d067','01a17ecd-8583-7b3a-b9eb-e484594900c9','01a17ecd-877a-75c0-a3b2-579f0d0a39e3',1,'2026-10-27 19:19:28.678'),('01a17ecd-a515-7a84-9f3b-4600e607d1ab','01a17ecd-8583-7b3a-b9eb-e484594900c9','01a17ecd-8821-796b-b882-4f2090d783eb',1,'2026-10-27 19:19:28.790'),('01a17ecd-a534-7193-a21b-6f8ce22e9cf7','01a17ecd-8583-7b3a-b9eb-e484594900c9','01a17ecd-8846-7b97-a945-a33410de3a88',1,'2026-10-27 19:19:28.820'),('01a17ecd-a5d5-7d6f-8f7d-0bc4cd08d7d8','01a17ecd-8583-7b3a-b9eb-e484594900c9','01a17ecd-88e9-729b-8c21-9dfe83b02f3c',1,'2026-10-27 19:19:28.981'),('01a17ecd-a6a7-7085-b359-402ad9cb6316','01a17ecd-8583-7b3a-b9eb-e484594900c9','01a17ecd-8a3f-754c-a58d-388f60259f21',1,'2026-10-27 19:19:29.191'),('01a17ecd-a6f0-7525-b86d-f40e302c68ed','01a17ecd-8583-7b3a-b9eb-e484594900c9','01a17ecd-8a81-7e82-9b06-71a48f84d7e4',1,'2026-10-27 19:19:29.264'),('01a17ecd-a743-7fb2-af71-64c6257a0528','01a17ecd-8583-7b3a-b9eb-e484594900c9','01a17ecd-8aa6-7fa3-b6ad-da1650c84ec2',1,'2026-10-27 19:19:29.347'),('01a17ecd-a82e-723a-9980-8f690256e911','01a17ecd-85a0-75a8-8920-670ee2d157c8','01a17ecd-86c6-795c-a467-2853bcb0506a',1,'2026-10-27 19:19:29.582'),('01a17ecd-a878-7788-bf2c-f2022dc631c9','01a17ecd-85a0-75a8-8920-670ee2d157c8','01a17ecd-86e4-7be1-9c47-9ed3b006449b',1,'2026-10-27 19:19:29.656'),('01a17ecd-a906-7435-8fb9-471b529c9b6d','01a17ecd-85a0-75a8-8920-670ee2d157c8','01a17ecd-88e9-729b-8c21-9dfe83b02f3c',1,'2026-10-27 19:19:29.798'),('01a17ecd-a95e-7a60-836c-860d536e5eb2','01a17ecd-85a0-75a8-8920-670ee2d157c8','01a17ecd-8b07-71f4-9d3f-f8b21cede940',1,'2026-10-27 19:19:29.887'),('01a17ecd-a9b2-74f9-83ae-e99d0049bb19','01a17ecd-85c5-712b-a049-52f2a41391e7','01a17ecd-86c6-795c-a467-2853bcb0506a',1,'2026-10-27 19:19:29.970'),('01a17ecd-a9d6-7772-b730-5279ebb65669','01a17ecd-85c5-712b-a049-52f2a41391e7','01a17ecd-86e4-7be1-9c47-9ed3b006449b',1,'2026-10-27 19:19:30.006'),('01a17ecd-a9f4-70fa-ac04-bbff1a011b2e','01a17ecd-85c5-712b-a049-52f2a41391e7','01a17ecd-877a-75c0-a3b2-579f0d0a39e3',1,'2026-10-27 19:19:30.036'),('01a17ecd-aa29-7605-8e7d-ea287a2c76fe','01a17ecd-85c5-712b-a049-52f2a41391e7','01a17ecd-87b8-74e3-a1d4-b2e96c38f518',1,'2026-10-27 19:19:30.089'),('01a17ecd-aa6c-709b-a210-48f980be406f','01a17ecd-85c5-712b-a049-52f2a41391e7','01a17ecd-8a3f-754c-a58d-388f60259f21',1,'2026-10-27 19:19:30.156'),('01a17ecd-aa8a-7740-87f3-30465ef0733d','01a17ecd-85c5-712b-a049-52f2a41391e7','01a17ecd-8a81-7e82-9b06-71a48f84d7e4',1,'2026-10-27 19:19:30.187'),('01a17ecd-aacd-7372-985c-462180f58d1b','01a17ecd-85c5-712b-a049-52f2a41391e7','01a17ecd-8c0d-77ef-87f1-a1df71aaec9f',1,'2026-10-27 19:19:30.253'),('01a17ecd-aaf1-7f5e-8e08-74f6c3bdf4a7','01a17ecd-85c5-712b-a049-52f2a41391e7','01a17ecd-8c4f-7e5b-9856-e338764b3064',1,'2026-10-27 19:19:30.289'),('01a17ecd-ab34-79a4-ac49-01107522479d','01a17ecd-85c5-712b-a049-52f2a41391e7','01a17ecd-8b07-71f4-9d3f-f8b21cede940',1,'2026-10-27 19:19:30.356'),('01a17ecd-ab52-7e8d-b2ad-e4e2eb02529d','01a17ecd-85c5-712b-a049-52f2a41391e7','01a17ecd-8b2b-7c23-8c87-96a1adcbe7ff',1,'2026-10-27 19:19:30.386'),('01a17ecd-aba8-73c7-a9c8-4e789ac3763e','01a17ecd-85e3-7a46-9e36-19f92d49b703','01a17ecd-86c6-795c-a467-2853bcb0506a',1,'2026-10-27 19:19:30.472'),('01a17ecd-abf1-722b-a442-4f6792b0bfa0','01a17ecd-85e3-7a46-9e36-19f92d49b703','01a17ecd-8821-796b-b882-4f2090d783eb',1,'2026-10-27 19:19:30.545'),('01a17ecd-ac34-7712-aff8-bef53d0f2b97','01a17ecd-8608-7b04-a206-79170aedfcc0','01a17ecd-86c6-795c-a467-2853bcb0506a',1,'2026-10-27 19:19:30.612'),('01a17ecd-ac57-7c3d-857c-4be3f227ff47','01a17ecd-8608-7b04-a206-79170aedfcc0','01a17ecd-86e4-7be1-9c47-9ed3b006449b',1,'2026-10-27 19:19:30.647'),('01a17ecd-ac76-755d-a9c8-c265375d1e57','01a17ecd-8608-7b04-a206-79170aedfcc0','01a17ecd-877a-75c0-a3b2-579f0d0a39e3',1,'2026-10-27 19:19:30.678'),('01a17ecd-ac9a-757b-ac70-6d937da7725f','01a17ecd-8608-7b04-a206-79170aedfcc0','01a17ecd-87b8-74e3-a1d4-b2e96c38f518',1,'2026-10-27 19:19:30.714'),('01a17ecd-acdd-7407-a2ca-d61b3b844975','01a17ecd-8608-7b04-a206-79170aedfcc0','01a17ecd-88e9-729b-8c21-9dfe83b02f3c',1,'2026-10-27 19:19:30.781'),('01a17ecd-acfc-70eb-9347-25eed7b4da69','01a17ecd-8608-7b04-a206-79170aedfcc0','01a17ecd-8974-71e4-8bc5-1c6d8b222b63',1,'2026-10-27 19:19:30.812'),('01a17ecd-ad1f-7437-9231-5e830ff32934','01a17ecd-8608-7b04-a206-79170aedfcc0','01a17ecd-89a9-7599-954e-fc1cb81d6754',1,'2026-10-27 19:19:30.847'),('01a17ecd-ad62-73e5-b534-343e20d8c8e6','01a17ecd-8608-7b04-a206-79170aedfcc0','01a17ecd-8821-796b-b882-4f2090d783eb',1,'2026-10-27 19:19:30.914'),('01a17ecd-ad81-7842-9182-eac121d61eda','01a17ecd-8608-7b04-a206-79170aedfcc0','01a17ecd-8846-7b97-a945-a33410de3a88',1,'2026-10-27 19:19:30.945'),('01a17ecd-ada5-78c5-87a9-09e509518f5e','01a17ecd-8608-7b04-a206-79170aedfcc0','01a17ecd-8888-7334-8e78-e3fea4e11e34',1,'2026-10-27 19:19:30.981'),('01a17ecd-ade7-7226-b914-94827cd3daef','01a17ecd-8608-7b04-a206-79170aedfcc0','01a17ecd-8a3f-754c-a58d-388f60259f21',1,'2026-10-27 19:19:31.047'),('01a17ecd-ae06-75b3-91a0-945e5319caef','01a17ecd-8608-7b04-a206-79170aedfcc0','01a17ecd-8a81-7e82-9b06-71a48f84d7e4',1,'2026-10-27 19:19:31.078'),('01a17ecd-ae2a-746f-aa38-519b8eb3a034','01a17ecd-8608-7b04-a206-79170aedfcc0','01a17ecd-8aa6-7fa3-b6ad-da1650c84ec2',1,'2026-10-27 19:19:31.114'),('01a17ecd-ae90-712a-8e46-74dc115dcc32','01a17ecd-8608-7b04-a206-79170aedfcc0','01a17ecd-8b07-71f4-9d3f-f8b21cede940',1,'2026-10-27 19:19:31.216'),('01a17ecd-aedf-70eb-9b4d-3c013b63778d','01a17ecd-8608-7b04-a206-79170aedfcc0','01a17ecd-8b2b-7c23-8c87-96a1adcbe7ff',1,'2026-10-27 19:19:31.295'),('01a17ecd-af24-7790-9451-c21909d10aa1','01a17ecd-8608-7b04-a206-79170aedfcc0','01a17ecd-8b6e-7273-abeb-5c8417e0cf97',1,'2026-10-27 19:19:31.364'),('01a17ecd-af43-7d41-b0bf-f66545b5ec1d','01a17ecd-8608-7b04-a206-79170aedfcc0','01a17ecd-8b8c-79cf-a08a-f1c440350744',1,'2026-10-27 19:19:31.395'),('01a17ecd-af86-7806-b397-835f86e5cdbc','01a17ecd-8608-7b04-a206-79170aedfcc0','01a17ecd-8c0d-77ef-87f1-a1df71aaec9f',1,'2026-10-27 19:19:31.462'),('01a17ecd-afaa-7ab6-9b5a-278f1e6a8f6d','01a17ecd-8608-7b04-a206-79170aedfcc0','01a17ecd-8c4f-7e5b-9856-e338764b3064',1,'2026-10-27 19:19:31.498'),('01a17ecd-afc8-7fab-94ea-0041e3570795','01a17ecd-8608-7b04-a206-79170aedfcc0','01a17ecd-8c6d-7cc4-ab4e-dd313c95bb09',1,'2026-10-27 19:19:31.528'),('01a17ecd-b00b-79aa-a4c3-ebc72631fa43','01a17ecd-8626-763c-9a43-80d46ed4555c','01a17ecd-8821-796b-b882-4f2090d783eb',1,'2026-10-27 19:19:31.595'),('01a17ecd-b02f-70ff-800b-bf7f0c0a5c20','01a17ecd-8626-763c-9a43-80d46ed4555c','01a17ecd-8846-7b97-a945-a33410de3a88',1,'2026-10-27 19:19:31.631'),('01a17ecd-b04d-7cb7-a07b-6e17dd77c7cc','01a17ecd-8626-763c-9a43-80d46ed4555c','01a17ecd-8888-7334-8e78-e3fea4e11e34',1,'2026-10-27 19:19:31.661'),('01a17ecd-b090-7021-a4ad-70bdb169765b','01a17ecd-8626-763c-9a43-80d46ed4555c','01a17ecd-8ce2-7619-a3a7-18b48d02af82',1,'2026-10-27 19:19:31.728'),('01a17ecd-b0b4-7b2b-8e86-c3ec6ea7b2c9','01a17ecd-8626-763c-9a43-80d46ed4555c','01a17ecd-8d30-73c8-883c-e8e14dbef102',1,'2026-10-27 19:19:31.764'),('01a17ecd-b0f7-736c-a9d0-baa63b4e6ff6','01a17ecd-8626-763c-9a43-80d46ed4555c','01a17ecd-8a3f-754c-a58d-388f60259f21',1,'2026-10-27 19:19:31.831'),('01a17ecd-b116-716f-a079-1ace04b8d58f','01a17ecd-8626-763c-9a43-80d46ed4555c','01a17ecd-8a81-7e82-9b06-71a48f84d7e4',1,'2026-10-27 19:19:31.862'),('01a17ecd-b158-7392-a8a4-be072d2ca7d7','01a17ecd-8660-7c11-a02e-b3a1524d338a','01a17ecd-8b07-71f4-9d3f-f8b21cede940',1,'2026-10-27 19:19:31.928'),('01a17ecd-b17c-768e-8b9f-7d7938b6283c','01a17ecd-8660-7c11-a02e-b3a1524d338a','01a17ecd-8b2b-7c23-8c87-96a1adcbe7ff',1,'2026-10-27 19:19:31.964'),('01a17ecd-b19b-7dd8-88fc-6631cc837be0','01a17ecd-8660-7c11-a02e-b3a1524d338a','01a17ecd-8b6e-7273-abeb-5c8417e0cf97',1,'2026-10-27 19:19:31.995'),('01a17ecd-b1de-738a-a0c1-cc99fd133084','01a17ecd-8660-7c11-a02e-b3a1524d338a','01a17ecd-8c0d-77ef-87f1-a1df71aaec9f',1,'2026-10-27 19:19:32.062'),('01a17ecd-b220-7b5c-bc8d-93e740e81377','01a17ecd-8660-7c11-a02e-b3a1524d338a','01a17ecd-88e9-729b-8c21-9dfe83b02f3c',1,'2026-10-27 19:19:32.128'),('01a17ecd-b244-7ea9-bb2c-b64959749ee1','01a17ecd-8660-7c11-a02e-b3a1524d338a','01a17ecd-8974-71e4-8bc5-1c6d8b222b63',1,'2026-10-27 19:19:32.164');
/*!40000 ALTER TABLE `lesson_progress` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `lessons`
--

DROP TABLE IF EXISTS `lessons`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `lessons` (
  `id` char(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `module_id` char(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `title` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `content` mediumtext COLLATE utf8mb4_unicode_ci,
  `video_s3_key` varchar(512) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `hls_playlist_url` varchar(512) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `subtitles_vtt_url` varchar(512) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `order_num` int(11) NOT NULL DEFAULT '1',
  `video_error` mediumtext COLLATE utf8mb4_unicode_ci,
  `video_status` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'NONE',
  `video_url` varchar(512) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `duration_label` varchar(16) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `lessons_module_id_foreign` (`module_id`),
  CONSTRAINT `lessons_module_id_foreign` FOREIGN KEY (`module_id`) REFERENCES `modules` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `lessons`
--

LOCK TABLES `lessons` WRITE;
/*!40000 ALTER TABLE `lessons` DISABLE KEYS */;
INSERT INTO `lessons` VALUES ('01a17ecd-7ede-75d7-bde5-9c9c86cf7b0f','01a17ecd-7e73-7347-9b74-4bdc3229866a','Семантика HTML','Изучаем семантические теги, структуру документа и доступность.',NULL,NULL,NULL,1,NULL,'NONE',NULL,'22:00'),('01a17ecd-7fae-7187-bda2-8daf8d854673','01a17ecd-7e73-7347-9b74-4bdc3229866a','Адаптивная вёрстка','Flexbox, Grid и адаптивность под планшеты.',NULL,NULL,NULL,2,NULL,'NONE',NULL,'27:30'),('01a17ecd-8006-7639-8030-e72c0991f249','01a17ecd-7ea8-7c4f-ab6d-390ca1b6a39a','Компоненты и состояние','Функциональные компоненты, хуки и поток данных.',NULL,NULL,NULL,1,NULL,'NONE',NULL,'29:40'),('01a17ecd-86c6-795c-a467-2853bcb0506a','01a17ecd-86a2-78e6-9081-dfc2c9f7bccc','Переменные и типы','В Python переменная создаётся присваиванием, тип определяется значением. Основные типы: int, float, str, bool.\n\n• Имя переменной описывает смысл\n• Функция type() показывает тип значения\n• Строки удобно форматировать f-строками\n\nПрактика: Напишите программу, которая хранит имя и возраст и выводит приветствие f-строкой.',NULL,NULL,NULL,1,NULL,'NONE',NULL,'24:10'),('01a17ecd-86e4-7be1-9c47-9ed3b006449b','01a17ecd-86a2-78e6-9081-dfc2c9f7bccc','Условия и циклы','Условия if, elif и else выбирают ветку выполнения, циклы for и while повторяют действия.\n\n• Отступ входит в синтаксис\n• range(n) даёт числа от 0 до n-1\n• break и continue управляют циклом\n\nПрактика: Выведите таблицу умножения на 7 с помощью цикла for.',NULL,NULL,NULL,2,NULL,'NONE',NULL,'31:45'),('01a17ecd-877a-75c0-a3b2-579f0d0a39e3','01a17ecd-8709-70ee-af06-b850d27e1a30','Функции','Функция объединяет действия под одним именем, принимает параметры и возвращает результат через return.\n\n• def задаёт функцию\n• Параметры могут иметь значения по умолчанию\n• Без return функция возвращает None\n\nПрактика: Напишите функцию area(w, h), которая возвращает площадь прямоугольника.',NULL,NULL,NULL,1,NULL,'NONE',NULL,'28:20'),('01a17ecd-87b8-74e3-a1d4-b2e96c38f518','01a17ecd-8709-70ee-af06-b850d27e1a30','Работа с файлами','Файлы читают и пишут через open() и менеджер контекста with, который сам закрывает файл.\n\n• Режимы r, w и a: чтение, запись, добавление\n• Читайте файл построчно циклом for\n• Указывайте encoding=\"utf-8\"\n\nПрактика: Прочитайте текстовый файл и посчитайте число строк и слов.',NULL,NULL,NULL,2,NULL,'NONE',NULL,'35:02'),('01a17ecd-8821-796b-b882-4f2090d783eb','01a17ecd-8804-7171-9155-3a1054a9e2a2','Принципы композиции','Композиция управляет вниманием: размер, контраст и расположение элементов задают порядок чтения.\n\n• Сетка даёт ритм и выравнивание\n• Свободное пространство группирует элементы\n• Один главный акцент на экран\n\nПрактика: Перерисуйте экран приложения так, чтобы главная кнопка была заметна за секунду.',NULL,NULL,NULL,1,NULL,'NONE',NULL,'19:30'),('01a17ecd-8846-7b97-a945-a33410de3a88','01a17ecd-8804-7171-9155-3a1054a9e2a2','Цвет и типографика','Цвет и типографика создают иерархию и настроение. Для текста важны контраст и читаемый размер.\n\n• Контраст текста не ниже 4,5:1\n• Не более двух гарнитур\n• Цвет не должен быть единственным носителем смысла\n\nПрактика: Подберите палитру из основного, нейтрального и семантических цветов.',NULL,NULL,NULL,2,NULL,'NONE',NULL,'26:15'),('01a17ecd-8888-7334-8e78-e3fea4e11e34','01a17ecd-8864-7ff5-bcf0-7d8a0b3db8e8','Прототипы в Figma','Прототип показывает поведение интерфейса до разработки. Связи между кадрами задают переходы.\n\n• Начинайте с простого сценария\n• Проверяйте путь пользователя от начала до цели\n• Тестируйте на пяти людях\n\nПрактика: Соберите кликабельный прототип онбординга из трёх экранов.',NULL,NULL,NULL,1,NULL,'NONE',NULL,'41:00'),('01a17ecd-88e9-729b-8c21-9dfe83b02f3c','01a17ecd-88cb-7532-a0ef-2bf2d4950406','Основы JS','JavaScript работает в браузере и на сервере. let и const объявляют переменные, функции являются значениями.\n\n• Используйте const по умолчанию\n• === сравнивает без приведения типов\n• map, filter и reduce заменяют многие циклы\n\nПрактика: Напишите функцию, которая возвращает квадраты чётных чисел из массива.',NULL,NULL,NULL,1,NULL,'NONE',NULL,'33:20'),('01a17ecd-8974-71e4-8bc5-1c6d8b222b63','01a17ecd-892f-7a58-bebe-1630534dd88c','Компоненты','Компонент React — функция, возвращающая JSX. Данные передаются сверху вниз через props.\n\n• Название компонента с заглавной буквы\n• Props только для чтения\n• Список требует уникального key\n\nПрактика: Сделайте компонент Card с заголовком и текстом из props.',NULL,NULL,NULL,1,NULL,'NONE',NULL,'29:40'),('01a17ecd-89a9-7599-954e-fc1cb81d6754','01a17ecd-892f-7a58-bebe-1630534dd88c','Хуки','Хуки добавляют функциям состояние и эффекты. useState хранит значение, useEffect выполняет побочные действия.\n\n• Хуки вызывают на верхнем уровне компонента\n• Массив зависимостей управляет запуском эффекта\n• Подписки очищают в return эффекта\n\nПрактика: Сделайте счётчик с кнопками плюс и минус на useState.',NULL,NULL,NULL,2,NULL,'NONE',NULL,'37:05'),('01a17ecd-8a3f-754c-a58d-388f60259f21','01a17ecd-8a1c-7b32-b7ab-77e49d1fa51e','Разметка страницы','HTML описывает смысл страницы. Теги header, main, section и footer помогают людям и поисковикам.\n\n• Один h1 на страницу\n• У изображений есть alt\n• Подпись label связана с полем формы\n\nПрактика: Разметьте страницу-визитку с шапкой, секциями и подвалом.',NULL,NULL,NULL,1,NULL,'NONE',NULL,'22:00'),('01a17ecd-8a81-7e82-9b06-71a48f84d7e4','01a17ecd-8a63-7598-95ce-f1c352d845c8','Стили и сетка','CSS отвечает за вид. Flexbox удобен для одномерных рядов, Grid для двумерных сеток.\n\n• Размеры текста лучше задавать в rem\n• gap заменяет внешние отступы между элементами\n• Специфичность решает конфликты стилей\n\nПрактика: Сверстайте галерею карточек на Grid в три колонки.',NULL,NULL,NULL,1,NULL,'NONE',NULL,'27:30'),('01a17ecd-8aa6-7fa3-b6ad-da1650c84ec2','01a17ecd-8a63-7598-95ce-f1c352d845c8','Адаптивная вёрстка','Адаптивная вёрстка подстраивает страницу под экран. Начинайте с мобильной версии и добавляйте медиа-запросы.\n\n• Метатег viewport обязателен\n• Изображениям задают max-width: 100%\n• Проверяйте три ширины экрана\n\nПрактика: Сделайте сетку карточек, которая на телефоне превращается в одну колонку.',NULL,NULL,NULL,2,NULL,'NONE',NULL,'30:10'),('01a17ecd-8b07-71f4-9d3f-f8b21cede940','01a17ecd-8ae9-71d0-b2c1-f977f4db5652','Таблицы и SELECT','База данных хранит данные в таблицах. SELECT выбирает столбцы, FROM указывает таблицу.\n\n• Лучше перечислять нужные столбцы, чем брать все\n• LIMIT ограничивает число строк\n• Регистр ключевых слов не важен\n\nПрактика: Выберите имена и города всех клиентов из таблицы customers.',NULL,NULL,NULL,1,NULL,'NONE',NULL,'21:40'),('01a17ecd-8b2b-7c23-8c87-96a1adcbe7ff','01a17ecd-8ae9-71d0-b2c1-f977f4db5652','Фильтры и сортировка','WHERE фильтрует строки, ORDER BY сортирует результат, AND и OR объединяют условия.\n\n• Текстовые значения пишут в кавычках\n• LIKE ищет по шаблону\n• DESC сортирует по убыванию\n\nПрактика: Найдите заказы дороже 1000 рублей за последний месяц и отсортируйте по сумме.',NULL,NULL,NULL,2,NULL,'NONE',NULL,'26:05'),('01a17ecd-8b6e-7273-abeb-5c8417e0cf97','01a17ecd-8b49-71ca-a6de-b1cf858d36cd','JOIN: связи таблиц','JOIN объединяет таблицы по ключу. INNER JOIN оставляет совпадения, LEFT JOIN сохраняет все строки левой таблицы.\n\n• Связь обычно идёт по id\n• Давайте таблицам короткие псевдонимы\n• Условие ON обязательно\n\nПрактика: Выведите клиентов с суммой их заказов, включая клиентов без заказов.',NULL,NULL,NULL,1,NULL,'NONE',NULL,'34:20'),('01a17ecd-8b8c-79cf-a08a-f1c440350744','01a17ecd-8b49-71ca-a6de-b1cf858d36cd','Группировка и агрегаты','GROUP BY собирает строки в группы, а COUNT, SUM и AVG считают итоги. HAVING фильтрует готовые группы.\n\n• WHERE работает до группировки, HAVING после\n• Столбец без агрегата должен быть в GROUP BY\n• COUNT(*) считает строки\n\nПрактика: Посчитайте выручку по месяцам и выберите месяцы выше среднего.',NULL,NULL,NULL,2,NULL,'NONE',NULL,'31:15'),('01a17ecd-8c0d-77ef-87f1-a1df71aaec9f','01a17ecd-8be1-705f-8650-bd676f57eaf9','Первый репозиторий','Git хранит историю изменений проекта. Репозиторий создаёт git init, снимки состояния фиксируют коммиты.\n\n• git status показывает изменения\n• git add готовит файлы к коммиту\n• Сообщение коммита описывает, что сделано\n\nПрактика: Создайте репозиторий, добавьте README и сделайте три осмысленных коммита.',NULL,NULL,NULL,1,NULL,'NONE',NULL,'18:50'),('01a17ecd-8c4f-7e5b-9856-e338764b3064','01a17ecd-8c2a-7648-a9a9-8219d65da73e','Ветки и слияние','Ветки позволяют работать над задачей изолированно. Готовую ветку сливают в основную командой merge.\n\n• Одна задача — одна ветка\n• Конфликты решают вручную и коммитят\n• Перед слиянием обновите ветку из main\n\nПрактика: Создайте ветку feature, внесите изменения и слейте её в main.',NULL,NULL,NULL,1,NULL,'NONE',NULL,'27:30'),('01a17ecd-8c6d-7cc4-ab4e-dd313c95bb09','01a17ecd-8c2a-7648-a9a9-8219d65da73e','Pull request и ревью','Pull request — запрос на слияние ветки с обсуждением. Ревью помогает находить ошибки и делиться знаниями.\n\n• Описывайте, что и зачем изменили\n• Делайте небольшие PR\n• Отвечайте на комментарии вежливо\n\nПрактика: Откройте PR со своими изменениями и оставьте ревью на чужой.',NULL,NULL,NULL,2,NULL,'NONE',NULL,'29:10'),('01a17ecd-8ce2-7619-a3a7-18b48d02af82','01a17ecd-8cb0-70f0-8028-90c5e21e3706','Auto layout','Auto layout автоматически расставляет элементы и меняет размер блока под содержимое.\n\n• Направление и отступы задают поведение\n• Hug и Fill определяют размер\n• Вложенный auto layout строит сложные интерфейсы\n\nПрактика: Соберите карточку товара на auto layout, чтобы она растягивалась по ширине.',NULL,NULL,NULL,1,NULL,'NONE',NULL,'23:25'),('01a17ecd-8d30-73c8-883c-e8e14dbef102','01a17ecd-8cb0-70f0-8028-90c5e21e3706','Компоненты и варианты','Компоненты повторно используют элементы, а варианты собирают состояния в одном наборе.\n\n• Изменение мастера обновляет все копии\n• Свойства варианта: состояние и размер\n• Называйте варианты предсказуемо\n\nПрактика: Создайте кнопку с вариантами default, hover и disabled.',NULL,NULL,NULL,2,NULL,'NONE',NULL,'28:40'),('01a17ecd-8da5-7df2-ae29-3760a3ce9632','01a17ecd-8d56-72a2-b3ee-cb0987fb4ff1','Интерактивные прототипы','Smart animate плавно переводит элементы между кадрами с одинаковыми слоями. Это основа микроанимаций.\n\n• Называйте слои одинаково на обоих кадрах\n• Длительность 200–400 мс\n• Анимация должна объяснять, а не отвлекать\n\nПрактика: Сделайте переключатель, который плавно двигает бегунок.',NULL,NULL,NULL,1,NULL,'NONE',NULL,'36:00');
/*!40000 ALTER TABLE `lessons` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `materials`
--

DROP TABLE IF EXISTS `materials`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `materials` (
  `id` char(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `lesson_id` char(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `title` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `file_url` varchar(512) COLLATE utf8mb4_unicode_ci NOT NULL,
  `mime_type` varchar(128) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `size_bytes` int(11) DEFAULT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  KEY `materials_lesson_id_foreign` (`lesson_id`),
  CONSTRAINT `materials_lesson_id_foreign` FOREIGN KEY (`lesson_id`) REFERENCES `lessons` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `materials`
--

LOCK TABLES `materials` WRITE;
/*!40000 ALTER TABLE `materials` DISABLE KEYS */;
INSERT INTO `materials` VALUES ('01a17ecd-8336-7a38-859f-e762434915a3','01a17ecd-7ede-75d7-bde5-9c9c86cf7b0f','Шпаргалка по HTML','/storage/materials/html-basics.txt','text/plain',101,'2026-10-27 19:19:20.118'),('01a17ecd-9a8a-76bb-8715-dde265e4b741','01a17ecd-86c6-795c-a467-2853bcb0506a','Шпаргалка: Python на одной странице','/storage/materials/lib-py.txt','text/plain',604,'2026-10-27 19:19:26.090'),('01a17ecd-9aa8-7af2-9445-b4ba4bda8727','01a17ecd-8c0d-77ef-87f1-a1df71aaec9f','Шпаргалка по Git','/storage/materials/lib-git.txt','text/plain',626,'2026-10-27 19:19:26.120'),('01a17ecd-9acc-7a0f-a827-8c627e7c15c1','01a17ecd-8b07-71f4-9d3f-f8b21cede940','Шпаргалка по SQL','/storage/materials/lib-sql.txt','text/plain',617,'2026-10-27 19:19:26.156'),('01a17ecd-9b28-7ce2-8495-68edbe01b207','01a17ecd-8a81-7e82-9b06-71a48f84d7e4','Flexbox и Grid: быстрый справочник','/storage/materials/lib-css.txt','text/plain',568,'2026-10-27 19:19:26.248'),('01a17ecd-9b46-71f5-8379-3c85fb05dcf3','01a17ecd-8ce2-7619-a3a7-18b48d02af82','Горячие клавиши Figma','/storage/materials/lib-fig.txt','text/plain',568,'2026-10-27 19:19:26.278'),('01a17ecd-9b6a-7500-81ba-d101ad75a89d','01a17ecd-8846-7b97-a945-a33410de3a88','Чек-лист доступного интерфейса','/storage/materials/lib-a11y.txt','text/plain',690,'2026-10-27 19:19:26.314'),('01a17ecd-9b89-7d8f-bb38-6fcd7f8cbc49','01a17ecd-7ede-75d7-bde5-9c9c86cf7b0f','Шаблон резюме джуниора','/storage/materials/lib-cv.txt','text/plain',645,'2026-10-27 19:19:26.345'),('01a17ecd-9bad-74b8-bd44-33cf92e6032b','01a17ecd-7ede-75d7-bde5-9c9c86cf7b0f','Вопросы для подготовки к собеседованию','/storage/materials/lib-iv.txt','text/plain',731,'2026-10-27 19:19:26.381');
/*!40000 ALTER TABLE `materials` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `migrations`
--

DROP TABLE IF EXISTS `migrations`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `migrations` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `migration` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `batch` int(11) NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=40 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `migrations`
--

LOCK TABLES `migrations` WRITE;
/*!40000 ALTER TABLE `migrations` DISABLE KEYS */;
INSERT INTO `migrations` VALUES (1,'0001_01_01_000000_create_users_table',1),(2,'0001_01_01_000001_create_cache_table',1),(3,'0001_01_01_000002_create_jobs_table',1),(4,'2026_10_17_000001_create_courses_table',1),(5,'2026_10_17_000002_create_modules_table',1),(6,'2026_10_17_000003_create_lessons_table',1),(7,'2026_10_17_000004_create_quizzes_table',1),(8,'2026_10_17_000005_create_questions_table',1),(9,'2026_10_17_000006_create_quiz_submissions_table',1),(10,'2026_10_17_000007_create_webinars_table',1),(11,'2026_10_17_000008_create_webinar_attendance_table',1),(12,'2026_10_17_000009_create_webinar_messages_table',1),(13,'2026_10_17_000010_create_webinar_poll_votes_table',1),(14,'2026_10_17_000011_create_forum_threads_table',1),(15,'2026_10_17_000012_create_forum_posts_table',1),(16,'2026_10_17_000013_create_certificates_table',1),(17,'2026_10_17_000014_create_enrollments_table',1),(18,'2026_10_17_000015_create_lesson_progress_table',1),(19,'2026_10_17_000016_create_video_keys_table',1),(20,'2026_10_17_000017_create_assignments_table',1),(21,'2026_10_17_000018_create_assignment_submissions_table',1),(22,'2026_10_17_000019_create_materials_table',1),(23,'2026_10_17_000020_create_notifications_table',1),(24,'2026_10_17_000021_create_events_table',1),(25,'2026_10_17_000022_create_event_rsvps_table',1),(26,'2026_10_17_000023_create_lab_tasks_table',1),(27,'2026_10_17_000024_create_lab_completions_table',1),(28,'2026_10_17_000025_create_lesson_notes_table',1),(29,'2026_10_17_000026_create_activity_days_table',1),(30,'2026_10_17_000027_create_audit_logs_table',1),(31,'2026_10_17_000028_add_enum_checks',1),(32,'2026_10_18_000029_add_certificate_snapshot',1),(33,'2026_10_21_000030_create_webinar_chat_flags_table',1),(34,'2026_10_26_000031_create_public_part_tables',1),(35,'2026_10_27_000032_add_certificates_user_course_unique',2),(36,'2026_10_27_000033_add_phase2_performance_indexes',2),(37,'2026_11_17_000032_add_avatar_to_users_table',2),(38,'2026_11_17_000033_create_categories_table',2),(39,'2026_11_17_000034_create_settings_table',2);
/*!40000 ALTER TABLE `migrations` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `modules`
--

DROP TABLE IF EXISTS `modules`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `modules` (
  `id` char(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `course_id` char(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `title` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `order_num` int(11) NOT NULL DEFAULT '1',
  PRIMARY KEY (`id`),
  KEY `modules_course_id_foreign` (`course_id`),
  CONSTRAINT `modules_course_id_foreign` FOREIGN KEY (`course_id`) REFERENCES `courses` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `modules`
--

LOCK TABLES `modules` WRITE;
/*!40000 ALTER TABLE `modules` DISABLE KEYS */;
INSERT INTO `modules` VALUES ('01a17ecd-7e73-7347-9b74-4bdc3229866a','01a17ecd-7e34-79e8-97ea-aa7c04cc0998','Модуль 1. HTML и CSS',1),('01a17ecd-7ea8-7c4f-ab6d-390ca1b6a39a','01a17ecd-7e34-79e8-97ea-aa7c04cc0998','Модуль 2. React',2),('01a17ecd-86a2-78e6-9081-dfc2c9f7bccc','01a17ecd-8685-75bd-812c-3157919d98f3','Модуль 1. Основы языка',1),('01a17ecd-8709-70ee-af06-b850d27e1a30','01a17ecd-8685-75bd-812c-3157919d98f3','Модуль 2. Функции и файлы',2),('01a17ecd-8804-7171-9155-3a1054a9e2a2','01a17ecd-87d8-7a4a-bcb0-beb66ddede9e','Модуль 1. Визуальный язык',1),('01a17ecd-8864-7ff5-bcf0-7d8a0b3db8e8','01a17ecd-87d8-7a4a-bcb0-beb66ddede9e','Модуль 2. Прототипирование',2),('01a17ecd-88cb-7532-a0ef-2bf2d4950406','01a17ecd-88a7-7a05-80f5-52a7d80c68ad','Модуль 1. JavaScript',1),('01a17ecd-892f-7a58-bebe-1630534dd88c','01a17ecd-88a7-7a05-80f5-52a7d80c68ad','Модуль 2. React',2),('01a17ecd-8a1c-7b32-b7ab-77e49d1fa51e','01a17ecd-89e8-7400-bd83-4d491739130e','Модуль 1. Разметка',1),('01a17ecd-8a63-7598-95ce-f1c352d845c8','01a17ecd-89e8-7400-bd83-4d491739130e','Модуль 2. Стили и адаптивность',2),('01a17ecd-8ae9-71d0-b2c1-f977f4db5652','01a17ecd-8ac6-75ce-818b-6190785945c5','Модуль 1. Первые запросы',1),('01a17ecd-8b49-71ca-a6de-b1cf858d36cd','01a17ecd-8ac6-75ce-818b-6190785945c5','Модуль 2. Связи и агрегаты',2),('01a17ecd-8be1-705f-8650-bd676f57eaf9','01a17ecd-8bb2-7f12-81cb-ac0b8179f66c','Модуль 1. Основы',1),('01a17ecd-8c2a-7648-a9a9-8219d65da73e','01a17ecd-8bb2-7f12-81cb-ac0b8179f66c','Модуль 2. Командная работа',2),('01a17ecd-8cb0-70f0-8028-90c5e21e3706','01a17ecd-8c93-770b-a5fc-e7d9aab76602','Модуль 1. Системный подход',1),('01a17ecd-8d56-72a2-b3ee-cb0987fb4ff1','01a17ecd-8c93-770b-a5fc-e7d9aab76602','Модуль 2. Анимации',2);
/*!40000 ALTER TABLE `modules` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `notifications`
--

DROP TABLE IF EXISTS `notifications`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `notifications` (
  `id` char(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `user_id` char(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `type` varchar(40) COLLATE utf8mb4_unicode_ci NOT NULL,
  `title` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `body` mediumtext COLLATE utf8mb4_unicode_ci,
  `link` varchar(512) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `is_read` tinyint(1) NOT NULL DEFAULT '0',
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  KEY `notifications_user_id_is_read_idx` (`user_id`,`is_read`),
  CONSTRAINT `notifications_user_id_foreign` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `notifications`
--

LOCK TABLES `notifications` WRITE;
/*!40000 ALTER TABLE `notifications` DISABLE KEYS */;
INSERT INTO `notifications` VALUES ('01a17ecd-c2a4-71f2-a6d0-a582322c48e5','01a17ecd-7c01-7f8f-be6e-16d40964911e','WEBINAR_NEW','Новый вебинар: Разбор домашних заданий по Python','Сегодня в 19:00','/webinars/01a17ecd-9bcc-7701-b25e-a826ca570e4e',1,'2026-10-27 19:19:36.356'),('01a17ecd-c2c2-7f8c-9ffb-0ac4d6a03b4e','01a17ecd-7c01-7f8f-be6e-16d40964911e','ASSIGNMENT_GRADED','Задание проверено: Условия и циклы','Оценка: 78/100. Отзыв: Работает. В следующий раз выведите и множитель.','/courses',1,'2026-10-27 19:19:36.387'),('01a17ecd-c2e6-700e-a641-1a372e310066','01a17ecd-7c01-7f8f-be6e-16d40964911e','ASSIGNMENT_NEW','Новое задание: Функции','Напишите функцию area(w, h)','/courses',1,'2026-10-27 19:19:36.422'),('01a191c4-46f5-7aa3-8d78-8637688bbea8','01a17ecd-8626-763c-9a43-80d46ed4555c','ASSIGNMENT_GRADED','Задание проверено: Задание: Auto layout','Оценка: 34/100','/lessons/01a17ecd-8ce2-7619-a3a7-18b48d02af82',0,'2026-10-31 11:42:01.973'),('01a191c4-62a6-7dcb-9030-9a5ebfd2f6f1','01a17ecd-8626-763c-9a43-80d46ed4555c','ASSIGNMENT_GRADED','Задание проверено: Задание: Auto layout','Оценка: 90/100','/lessons/01a17ecd-8ce2-7619-a3a7-18b48d02af82',0,'2026-10-31 11:42:09.061');
/*!40000 ALTER TABLE `notifications` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `questions`
--

DROP TABLE IF EXISTS `questions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `questions` (
  `id` char(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `quiz_id` char(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `type` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `prompt` mediumtext COLLATE utf8mb4_unicode_ci NOT NULL,
  `points` int(11) NOT NULL DEFAULT '1',
  `payload` json NOT NULL,
  `order_num` int(11) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `questions_quiz_id_foreign` (`quiz_id`),
  CONSTRAINT `questions_quiz_id_foreign` FOREIGN KEY (`quiz_id`) REFERENCES `quizzes` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `questions`
--

LOCK TABLES `questions` WRITE;
/*!40000 ALTER TABLE `questions` DISABLE KEYS */;
INSERT INTO `questions` VALUES ('01a17ecd-80b4-79dc-8ea1-ff99ae321b40','01a17ecd-804f-7044-9144-54270c3178a7','SINGLE_CHOICE','Какой тег описывает основной контент страницы?',2,'{\"options\": [{\"id\": \"a\", \"text\": \"<main>\", \"isCorrect\": true}, {\"id\": \"b\", \"text\": \"<div>\", \"isCorrect\": false}, {\"id\": \"c\", \"text\": \"<span>\", \"isCorrect\": false}]}',1),('01a17ecd-80da-78eb-8043-999d456491ec','01a17ecd-804f-7044-9144-54270c3178a7','MULTIPLE_CHOICE','Выберите семантические элементы',2,'{\"options\": [{\"id\": \"a\", \"text\": \"<article>\", \"isCorrect\": true}, {\"id\": \"b\", \"text\": \"<section>\", \"isCorrect\": true}, {\"id\": \"c\", \"text\": \"<b>\", \"isCorrect\": false}]}',2),('01a17ecd-80f8-7d93-9315-bda2a3a235c6','01a17ecd-804f-7044-9144-54270c3178a7','MATCHING','Сопоставьте тег и назначение',2,'{\"matchingPairs\": [{\"leftId\": \"l1\", \"rightId\": \"r1\", \"leftText\": \"<nav>\", \"rightText\": \"Навигация\"}, {\"leftId\": \"l2\", \"rightId\": \"r2\", \"leftText\": \"<footer>\", \"rightText\": \"Подвал\"}]}',3),('01a17ecd-815f-7d5d-954c-b88bed64fc63','01a17ecd-804f-7044-9144-54270c3178a7','OPEN_ANSWER','Как называется стандарт доступности веб-контента? (аббревиатура)',2,'{\"caseSensitive\": false, \"correctAnswers\": [\"WCAG\"]}',4),('01a17ecd-91bc-7379-972b-c4e714397287','01a17ecd-919e-7c36-9ae7-b2837b60b6e5','SINGLE_CHOICE','Какой тип у значения 3.14?',1,'{\"options\": [{\"id\": \"a\", \"text\": \"int\", \"isCorrect\": false}, {\"id\": \"b\", \"text\": \"float\", \"isCorrect\": true}, {\"id\": \"c\", \"text\": \"str\", \"isCorrect\": false}, {\"id\": \"d\", \"text\": \"bool\", \"isCorrect\": false}]}',1),('01a17ecd-91e0-70e9-8500-092b271b1735','01a17ecd-919e-7c36-9ae7-b2837b60b6e5','SINGLE_CHOICE','Верно ли, что tuple нельзя изменить после создания?',1,'{\"options\": [{\"id\": \"a\", \"text\": \"Верно\", \"isCorrect\": true}, {\"id\": \"b\", \"text\": \"Неверно\", \"isCorrect\": false}]}',2),('01a17ecd-91fe-7313-b117-5cde791d3ef9','01a17ecd-919e-7c36-9ae7-b2837b60b6e5','MATCHING','Сопоставьте структуру и пример',1,'{\"matchingPairs\": [{\"leftId\": \"l1\", \"rightId\": \"r1\", \"leftText\": \"list\", \"rightText\": \"[1, 2, 3]\"}, {\"leftId\": \"l2\", \"rightId\": \"r2\", \"leftText\": \"dict\", \"rightText\": \"{\'a\': 1}\"}, {\"leftId\": \"l3\", \"rightId\": \"r3\", \"leftText\": \"tuple\", \"rightText\": \"(1, 2, 3)\"}]}',3),('01a17ecd-9223-7211-a2f9-93d0a926f137','01a17ecd-919e-7c36-9ae7-b2837b60b6e5','OPEN_ANSWER','Какое ключевое слово объявляет функцию?',1,'{\"caseSensitive\": false, \"correctAnswers\": [\"def\"]}',4),('01a17ecd-9241-716c-a041-c236a5055cd9','01a17ecd-919e-7c36-9ae7-b2837b60b6e5','OPEN_ANSWER','Какой оператор делит нацело?',1,'{\"caseSensitive\": false, \"correctAnswers\": [\"//\"]}',5),('01a17ecd-9284-74dd-bac7-475d80b4a211','01a17ecd-9266-7cde-9e75-0ed558a45f52','SINGLE_CHOICE','Сколько раз выполнится цикл for i in range(3)?',1,'{\"options\": [{\"id\": \"a\", \"text\": \"2\", \"isCorrect\": false}, {\"id\": \"b\", \"text\": \"3\", \"isCorrect\": true}, {\"id\": \"c\", \"text\": \"4\", \"isCorrect\": false}]}',1),('01a17ecd-92a8-718b-a524-85897c23e6f0','01a17ecd-9266-7cde-9e75-0ed558a45f52','SINGLE_CHOICE','Что вернёт len([1, 2, 3, 4])?',1,'{\"options\": [{\"id\": \"a\", \"text\": \"3\", \"isCorrect\": false}, {\"id\": \"b\", \"text\": \"4\", \"isCorrect\": true}, {\"id\": \"c\", \"text\": \"5\", \"isCorrect\": false}]}',2),('01a17ecd-92c6-774e-af28-f3b125db7b11','01a17ecd-9266-7cde-9e75-0ed558a45f52','MULTIPLE_CHOICE','Какие значения считаются ложными в условии?',1,'{\"options\": [{\"id\": \"a\", \"text\": \"0\", \"isCorrect\": true}, {\"id\": \"b\", \"text\": \"\\\"\\\"\", \"isCorrect\": true}, {\"id\": \"c\", \"text\": \"[]\", \"isCorrect\": true}, {\"id\": \"d\", \"text\": \"\\\"0\\\"\", \"isCorrect\": false}]}',3),('01a17ecd-9301-7cf1-98af-d530180e707b','01a17ecd-9266-7cde-9e75-0ed558a45f52','OPEN_ANSWER','Какое слово досрочно прерывает цикл?',1,'{\"caseSensitive\": false, \"correctAnswers\": [\"break\"]}',4),('01a17ecd-9336-7427-abc5-45691cd89b00','01a17ecd-9266-7cde-9e75-0ed558a45f52','OPEN_ANSWER','Какое слово пропускает текущую итерацию?',1,'{\"caseSensitive\": false, \"correctAnswers\": [\"continue\"]}',5),('01a17ecd-9354-723c-a830-75842ad647dc','01a17ecd-9266-7cde-9e75-0ed558a45f52','MATCHING','Сопоставьте метод списка и действие',1,'{\"matchingPairs\": [{\"leftId\": \"l1\", \"rightId\": \"r1\", \"leftText\": \"append\", \"rightText\": \"добавить в конец\"}, {\"leftId\": \"l2\", \"rightId\": \"r2\", \"leftText\": \"pop\", \"rightText\": \"убрать и вернуть последний\"}, {\"leftId\": \"l3\", \"rightId\": \"r3\", \"leftText\": \"sort\", \"rightText\": \"упорядочить список\"}]}',6),('01a17ecd-93dd-78fe-b037-fe5e26c38382','01a17ecd-93a3-761d-9fed-88a6ff6866e3','SINGLE_CHOICE','Какое ключевое слово объявляет константу?',1,'{\"options\": [{\"id\": \"a\", \"text\": \"var\", \"isCorrect\": false}, {\"id\": \"b\", \"text\": \"let\", \"isCorrect\": false}, {\"id\": \"c\", \"text\": \"const\", \"isCorrect\": true}]}',1),('01a17ecd-9414-7071-812d-9d23bee14a39','01a17ecd-93a3-761d-9fed-88a6ff6866e3','SINGLE_CHOICE','Что вернёт typeof null?',1,'{\"options\": [{\"id\": \"a\", \"text\": \"null\", \"isCorrect\": false}, {\"id\": \"b\", \"text\": \"object\", \"isCorrect\": true}, {\"id\": \"c\", \"text\": \"undefined\", \"isCorrect\": false}]}',2),('01a17ecd-9451-7d48-b9e0-69ed63919dd7','01a17ecd-93a3-761d-9fed-88a6ff6866e3','MULTIPLE_CHOICE','Какие методы массива возвращают новый массив?',1,'{\"options\": [{\"id\": \"a\", \"text\": \"map\", \"isCorrect\": true}, {\"id\": \"b\", \"text\": \"filter\", \"isCorrect\": true}, {\"id\": \"c\", \"text\": \"forEach\", \"isCorrect\": false}, {\"id\": \"d\", \"text\": \"slice\", \"isCorrect\": true}]}',3),('01a17ecd-946f-7541-8359-3a76761d8c28','01a17ecd-93a3-761d-9fed-88a6ff6866e3','OPEN_ANSWER','Какой оператор проверяет равенство без приведения типов? Введите символы.',1,'{\"caseSensitive\": false, \"correctAnswers\": [\"===\"]}',4),('01a17ecd-9494-7ed1-8d9a-3ead3623d351','01a17ecd-93a3-761d-9fed-88a6ff6866e3','MATCHING','Сопоставьте метод и назначение',1,'{\"matchingPairs\": [{\"leftId\": \"l1\", \"rightId\": \"r1\", \"leftText\": \"map\", \"rightText\": \"преобразовать элементы\"}, {\"leftId\": \"l2\", \"rightId\": \"r2\", \"leftText\": \"filter\", \"rightText\": \"отобрать элементы\"}, {\"leftId\": \"l3\", \"rightId\": \"r3\", \"leftText\": \"reduce\", \"rightText\": \"свернуть в одно значение\"}]}',5),('01a17ecd-94b2-7ae0-b47e-bf7bee34b531','01a17ecd-93a3-761d-9fed-88a6ff6866e3','SINGLE_CHOICE','Что такое замыкание?',1,'{\"options\": [{\"id\": \"a\", \"text\": \"Функция, которая помнит переменные места создания\", \"isCorrect\": true}, {\"id\": \"b\", \"text\": \"Способ закрыть окно браузера\", \"isCorrect\": false}, {\"id\": \"c\", \"text\": \"Цикл без условия\", \"isCorrect\": false}]}',6),('01a17ecd-9521-74dd-bb23-2b0c1bbfe3ba','01a17ecd-94e0-743d-a7a5-91e20f03b315','SINGLE_CHOICE','Какой хук хранит состояние компонента?',1,'{\"options\": [{\"id\": \"a\", \"text\": \"useEffect\", \"isCorrect\": false}, {\"id\": \"b\", \"text\": \"useState\", \"isCorrect\": true}, {\"id\": \"c\", \"text\": \"useRef\", \"isCorrect\": false}]}',1),('01a17ecd-9540-76b5-8432-bfe80747aef3','01a17ecd-94e0-743d-a7a5-91e20f03b315','SINGLE_CHOICE','Когда выполняется useEffect с пустым массивом зависимостей?',1,'{\"options\": [{\"id\": \"a\", \"text\": \"При каждом рендере\", \"isCorrect\": false}, {\"id\": \"b\", \"text\": \"Один раз после первого рендера\", \"isCorrect\": true}, {\"id\": \"c\", \"text\": \"Никогда\", \"isCorrect\": false}]}',2),('01a17ecd-9564-77f1-a652-ab496bfa6df0','01a17ecd-94e0-743d-a7a5-91e20f03b315','MULTIPLE_CHOICE','Какие утверждения о props верны?',1,'{\"options\": [{\"id\": \"a\", \"text\": \"Передаются от родителя к потомку\", \"isCorrect\": true}, {\"id\": \"b\", \"text\": \"Компонент может менять props напрямую\", \"isCorrect\": false}, {\"id\": \"c\", \"text\": \"Похожи на аргументы функции\", \"isCorrect\": true}]}',3),('01a17ecd-9582-757b-ab70-d3d9b43748b8','01a17ecd-94e0-743d-a7a5-91e20f03b315','OPEN_ANSWER','Как называется специальный атрибут для уникальности элементов списка?',1,'{\"caseSensitive\": false, \"correctAnswers\": [\"key\"]}',4),('01a17ecd-95b7-74f4-b212-be54a9249d16','01a17ecd-94e0-743d-a7a5-91e20f03b315','MATCHING','Сопоставьте хук и назначение',1,'{\"matchingPairs\": [{\"leftId\": \"l1\", \"rightId\": \"r1\", \"leftText\": \"useState\", \"rightText\": \"состояние\"}, {\"leftId\": \"l2\", \"rightId\": \"r2\", \"leftText\": \"useEffect\", \"rightText\": \"побочные эффекты\"}, {\"leftId\": \"l3\", \"rightId\": \"r3\", \"leftText\": \"useRef\", \"rightText\": \"ссылка на DOM-элемент\"}]}',5),('01a17ecd-95fa-79a9-a48e-b49307555831','01a17ecd-95d6-7c1c-8b70-1469369b3134','SINGLE_CHOICE','Какой минимальный контраст обычного текста по WCAG AA?',1,'{\"options\": [{\"id\": \"a\", \"text\": \"3:1\", \"isCorrect\": false}, {\"id\": \"b\", \"text\": \"4.5:1\", \"isCorrect\": true}, {\"id\": \"c\", \"text\": \"7:1\", \"isCorrect\": false}]}',1),('01a17ecd-9618-775a-8f36-e46b07912be5','01a17ecd-95d6-7c1c-8b70-1469369b3134','SINGLE_CHOICE','Какой приём делит макет сеткой 3 на 3 и ставит акценты на пересечениях?',1,'{\"options\": [{\"id\": \"a\", \"text\": \"Правило третей\", \"isCorrect\": true}, {\"id\": \"b\", \"text\": \"Правило пяти секунд\", \"isCorrect\": false}, {\"id\": \"c\", \"text\": \"Золотая рыбка\", \"isCorrect\": false}]}',2),('01a17ecd-963d-7d49-9d08-a351b58356f7','01a17ecd-95d6-7c1c-8b70-1469369b3134','MULTIPLE_CHOICE','Что относится к принципам гештальта?',1,'{\"options\": [{\"id\": \"a\", \"text\": \"Близость\", \"isCorrect\": true}, {\"id\": \"b\", \"text\": \"Сходство\", \"isCorrect\": true}, {\"id\": \"c\", \"text\": \"Скорость загрузки\", \"isCorrect\": false}, {\"id\": \"d\", \"text\": \"Замкнутость\", \"isCorrect\": true}]}',3),('01a17ecd-965b-7413-8e4f-979c293b80e6','01a17ecd-95d6-7c1c-8b70-1469369b3134','OPEN_ANSWER','Как называется расстояние между строками текста?',1,'{\"caseSensitive\": false, \"correctAnswers\": [\"интерлиньяж\", \"межстрочный интервал\", \"межстрочный\", \"лидинг\"]}',4),('01a17ecd-967f-757b-beb0-9abf0ecc09d8','01a17ecd-95d6-7c1c-8b70-1469369b3134','MATCHING','Сопоставьте роль цвета и применение',1,'{\"matchingPairs\": [{\"leftId\": \"l1\", \"rightId\": \"r1\", \"leftText\": \"Основной\", \"rightText\": \"главные кнопки и акценты\"}, {\"leftId\": \"l2\", \"rightId\": \"r2\", \"leftText\": \"Нейтральный\", \"rightText\": \"фон и текст\"}, {\"leftId\": \"l3\", \"rightId\": \"r3\", \"leftText\": \"Семантический\", \"rightText\": \"успех, ошибка, предупреждение\"}]}',5),('01a17ecd-969e-72d1-8b9d-0b5f2ee92251','01a17ecd-95d6-7c1c-8b70-1469369b3134','SINGLE_CHOICE','Сколько шрифтовых гарнитур разумно использовать в одном макете?',1,'{\"options\": [{\"id\": \"a\", \"text\": \"1–2\", \"isCorrect\": true}, {\"id\": \"b\", \"text\": \"5–6\", \"isCorrect\": false}, {\"id\": \"c\", \"text\": \"Чем больше, тем лучше\", \"isCorrect\": false}]}',6),('01a17ecd-96e0-7c9f-8599-95ec6717a47c','01a17ecd-96c2-70a6-9c90-df64b2dc9976','SINGLE_CHOICE','Как называется функция автоматической подстройки блока под содержимое?',1,'{\"options\": [{\"id\": \"a\", \"text\": \"Auto layout\", \"isCorrect\": true}, {\"id\": \"b\", \"text\": \"Boolean group\", \"isCorrect\": false}, {\"id\": \"c\", \"text\": \"Frame lock\", \"isCorrect\": false}]}',1),('01a17ecd-9705-7db0-a8e5-3cb746b77adf','01a17ecd-96c2-70a6-9c90-df64b2dc9976','SINGLE_CHOICE','Что произойдёт при изменении мастер-компонента?',1,'{\"options\": [{\"id\": \"a\", \"text\": \"Обновятся все его копии\", \"isCorrect\": true}, {\"id\": \"b\", \"text\": \"Удалится страница\", \"isCorrect\": false}, {\"id\": \"c\", \"text\": \"Файл экспортируется в PDF\", \"isCorrect\": false}]}',2),('01a17ecd-9723-7099-88e5-6d8baecb331b','01a17ecd-96c2-70a6-9c90-df64b2dc9976','MULTIPLE_CHOICE','Какие переходы доступны в прототипе Figma?',1,'{\"options\": [{\"id\": \"a\", \"text\": \"Smart animate\", \"isCorrect\": true}, {\"id\": \"b\", \"text\": \"Dissolve\", \"isCorrect\": true}, {\"id\": \"c\", \"text\": \"Slide in\", \"isCorrect\": true}, {\"id\": \"d\", \"text\": \"Compile\", \"isCorrect\": false}]}',3),('01a17ecd-9747-7229-8822-e2655ac3907d','01a17ecd-96c2-70a6-9c90-df64b2dc9976','OPEN_ANSWER','Как называется набор состояний одного компонента (обычная, наведение, нажата)?',1,'{\"caseSensitive\": false, \"correctAnswers\": [\"variants\", \"варианты\", \"вариант\"]}',4),('01a17ecd-9766-702b-b1f2-03c33982de1a','01a17ecd-96c2-70a6-9c90-df64b2dc9976','MATCHING','Сопоставьте объект и назначение',1,'{\"matchingPairs\": [{\"leftId\": \"l1\", \"rightId\": \"r1\", \"leftText\": \"Frame\", \"rightText\": \"контейнер с границами экрана\"}, {\"leftId\": \"l2\", \"rightId\": \"r2\", \"leftText\": \"Component\", \"rightText\": \"повторно используемый элемент\"}, {\"leftId\": \"l3\", \"rightId\": \"r3\", \"leftText\": \"Style\", \"rightText\": \"общие цвета и шрифты\"}]}',5),('01a17ecd-97bb-7333-81e7-0998f6068c8c','01a17ecd-978a-77ad-b951-790eea963747','SINGLE_CHOICE','Какой тег задаёт основной заголовок страницы?',1,'{\"options\": [{\"id\": \"a\", \"text\": \"<h1>\", \"isCorrect\": true}, {\"id\": \"b\", \"text\": \"<head>\", \"isCorrect\": false}, {\"id\": \"c\", \"text\": \"<title>\", \"isCorrect\": false}]}',1),('01a17ecd-97e6-71dc-acbf-8acf26b87abe','01a17ecd-978a-77ad-b951-790eea963747','SINGLE_CHOICE','Какая запись включает flex-контейнер?',1,'{\"options\": [{\"id\": \"a\", \"text\": \"display: flex\", \"isCorrect\": true}, {\"id\": \"b\", \"text\": \"flex: container\", \"isCorrect\": false}, {\"id\": \"c\", \"text\": \"position: flex\", \"isCorrect\": false}]}',2),('01a17ecd-9804-7e4e-8c5a-443762e2d8c7','01a17ecd-978a-77ad-b951-790eea963747','MULTIPLE_CHOICE','Какие единицы относительные?',1,'{\"options\": [{\"id\": \"a\", \"text\": \"px\", \"isCorrect\": false}, {\"id\": \"b\", \"text\": \"rem\", \"isCorrect\": true}, {\"id\": \"c\", \"text\": \"%\", \"isCorrect\": true}, {\"id\": \"d\", \"text\": \"vw\", \"isCorrect\": true}]}',3),('01a17ecd-9828-7cff-98af-420c2217ebfd','01a17ecd-978a-77ad-b951-790eea963747','OPEN_ANSWER','Какой атрибут тега img задаёт альтернативный текст?',1,'{\"caseSensitive\": false, \"correctAnswers\": [\"alt\"]}',4),('01a17ecd-9847-73c7-9181-6abf39b2f1a0','01a17ecd-978a-77ad-b951-790eea963747','MATCHING','Сопоставьте свойство и действие',1,'{\"matchingPairs\": [{\"leftId\": \"l1\", \"rightId\": \"r1\", \"leftText\": \"margin\", \"rightText\": \"внешний отступ\"}, {\"leftId\": \"l2\", \"rightId\": \"r2\", \"leftText\": \"padding\", \"rightText\": \"внутренний отступ\"}, {\"leftId\": \"l3\", \"rightId\": \"r3\", \"leftText\": \"border\", \"rightText\": \"рамка\"}]}',5),('01a17ecd-986b-72f9-a536-235ce7626f59','01a17ecd-978a-77ad-b951-790eea963747','SINGLE_CHOICE','Какой медиа-запрос применяется к экранам не шире 600 пикселей?',1,'{\"options\": [{\"id\": \"a\", \"text\": \"@media (max-width: 600px)\", \"isCorrect\": true}, {\"id\": \"b\", \"text\": \"@media (min-width: 600px)\", \"isCorrect\": false}, {\"id\": \"c\", \"text\": \"@media screen only\", \"isCorrect\": false}]}',6),('01a17ecd-98ae-75ad-8583-06104d5444b9','01a17ecd-988a-7c1f-82c8-27fb2ebf5a62','SINGLE_CHOICE','Какая команда выбирает данные из таблицы?',1,'{\"options\": [{\"id\": \"a\", \"text\": \"SELECT\", \"isCorrect\": true}, {\"id\": \"b\", \"text\": \"INSERT\", \"isCorrect\": false}, {\"id\": \"c\", \"text\": \"DELETE\", \"isCorrect\": false}]}',1),('01a17ecd-98cc-7574-8938-c8d1e8148758','01a17ecd-988a-7c1f-82c8-27fb2ebf5a62','SINGLE_CHOICE','Чем LEFT JOIN отличается от INNER JOIN?',1,'{\"options\": [{\"id\": \"a\", \"text\": \"LEFT JOIN сохраняет все строки левой таблицы\", \"isCorrect\": true}, {\"id\": \"b\", \"text\": \"INNER JOIN всегда быстрее\", \"isCorrect\": false}, {\"id\": \"c\", \"text\": \"Ничем\", \"isCorrect\": false}]}',2),('01a17ecd-98f0-75fb-a981-320b24747500','01a17ecd-988a-7c1f-82c8-27fb2ebf5a62','MULTIPLE_CHOICE','Какие функции агрегирующие?',1,'{\"options\": [{\"id\": \"a\", \"text\": \"COUNT\", \"isCorrect\": true}, {\"id\": \"b\", \"text\": \"SUM\", \"isCorrect\": true}, {\"id\": \"c\", \"text\": \"LOWER\", \"isCorrect\": false}, {\"id\": \"d\", \"text\": \"AVG\", \"isCorrect\": true}]}',3),('01a17ecd-992d-7295-aca5-db6e53832c10','01a17ecd-988a-7c1f-82c8-27fb2ebf5a62','OPEN_ANSWER','Какое слово фильтрует уже сгруппированные данные?',1,'{\"caseSensitive\": false, \"correctAnswers\": [\"having\"]}',4),('01a17ecd-9965-7d90-bf20-7a5104ff6dec','01a17ecd-988a-7c1f-82c8-27fb2ebf5a62','MATCHING','Сопоставьте оператор и назначение',1,'{\"matchingPairs\": [{\"leftId\": \"l1\", \"rightId\": \"r1\", \"leftText\": \"WHERE\", \"rightText\": \"фильтр строк до группировки\"}, {\"leftId\": \"l2\", \"rightId\": \"r2\", \"leftText\": \"GROUP BY\", \"rightText\": \"объединение строк в группы\"}, {\"leftId\": \"l3\", \"rightId\": \"r3\", \"leftText\": \"ORDER BY\", \"rightText\": \"сортировка результата\"}]}',5),('01a17ecd-99c1-75bd-a47b-6e3020f514ee','01a17ecd-999d-7ae2-9d61-273760d7557f','SINGLE_CHOICE','Какая команда создаёт коммит?',1,'{\"options\": [{\"id\": \"a\", \"text\": \"git commit\", \"isCorrect\": true}, {\"id\": \"b\", \"text\": \"git push\", \"isCorrect\": false}, {\"id\": \"c\", \"text\": \"git clone\", \"isCorrect\": false}]}',1),('01a17ecd-99df-7695-8489-1f24dceaa5cb','01a17ecd-999d-7ae2-9d61-273760d7557f','SINGLE_CHOICE','Что делает git pull?',1,'{\"options\": [{\"id\": \"a\", \"text\": \"Получает и объединяет изменения из удалённого репозитория\", \"isCorrect\": true}, {\"id\": \"b\", \"text\": \"Удаляет ветку\", \"isCorrect\": false}, {\"id\": \"c\", \"text\": \"Создаёт тег\", \"isCorrect\": false}]}',2),('01a17ecd-9a03-7dd9-9aac-7226045f2280','01a17ecd-999d-7ae2-9d61-273760d7557f','MULTIPLE_CHOICE','Что относится к хорошим практикам коммитов?',1,'{\"options\": [{\"id\": \"a\", \"text\": \"Короткие понятные сообщения\", \"isCorrect\": true}, {\"id\": \"b\", \"text\": \"Один коммит на всю неделю\", \"isCorrect\": false}, {\"id\": \"c\", \"text\": \"Небольшие логические изменения\", \"isCorrect\": true}, {\"id\": \"d\", \"text\": \"Коммитить пароли\", \"isCorrect\": false}]}',3),('01a17ecd-9a22-70f3-a5a1-3a457c186f64','01a17ecd-999d-7ae2-9d61-273760d7557f','OPEN_ANSWER','Как сокращённо называется запрос на слияние ветки в GitHub?',1,'{\"caseSensitive\": false, \"correctAnswers\": [\"pr\", \"pull request\"]}',4),('01a17ecd-9a46-70ac-ac10-e9b3fd856174','01a17ecd-999d-7ae2-9d61-273760d7557f','MATCHING','Сопоставьте команду и действие',1,'{\"matchingPairs\": [{\"leftId\": \"l1\", \"rightId\": \"r1\", \"leftText\": \"branch\", \"rightText\": \"ветка разработки\"}, {\"leftId\": \"l2\", \"rightId\": \"r2\", \"leftText\": \"merge\", \"rightText\": \"слияние веток\"}, {\"leftId\": \"l3\", \"rightId\": \"r3\", \"leftText\": \"rebase\", \"rightText\": \"перенос коммитов на новую базу\"}]}',5);
/*!40000 ALTER TABLE `questions` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `quiz_submissions`
--

DROP TABLE IF EXISTS `quiz_submissions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `quiz_submissions` (
  `id` char(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `quiz_id` char(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `student_id` char(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `score` int(11) NOT NULL,
  `passed` tinyint(1) NOT NULL,
  `answers_payload` json NOT NULL,
  `submitted_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  KEY `quiz_submissions_quiz_student_idx` (`quiz_id`,`student_id`),
  KEY `quiz_submissions_student_submitted_idx` (`student_id`,`submitted_at`),
  CONSTRAINT `quiz_submissions_quiz_id_foreign` FOREIGN KEY (`quiz_id`) REFERENCES `quizzes` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `quiz_submissions_student_id_foreign` FOREIGN KEY (`student_id`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `quiz_submissions`
--

LOCK TABLES `quiz_submissions` WRITE;
/*!40000 ALTER TABLE `quiz_submissions` DISABLE KEYS */;
INSERT INTO `quiz_submissions` VALUES ('01a17ecd-b2ea-7638-8fda-9a4d27c7ce7e','01a17ecd-919e-7c36-9ae7-b2837b60b6e5','01a17ecd-7c01-7f8f-be6e-16d40964911e',70,1,'{}','2026-10-26 19:19:32.330'),('01a17ecd-b30c-7d3c-9101-fdeb5e6cc52c','01a17ecd-9266-7cde-9e75-0ed558a45f52','01a17ecd-7c01-7f8f-be6e-16d40964911e',77,1,'{}','2026-10-25 19:19:32.364'),('01a17ecd-b376-7138-bbe2-c6dbf3e48a91','01a17ecd-95d6-7c1c-8b70-1469369b3134','01a17ecd-7c01-7f8f-be6e-16d40964911e',84,1,'{}','2026-10-24 19:19:32.470'),('01a17ecd-b3a8-73e8-b967-8a5dbb41ee60','01a17ecd-978a-77ad-b951-790eea963747','01a17ecd-7c01-7f8f-be6e-16d40964911e',70,1,'{}','2026-10-23 19:19:32.520'),('01a17ecd-b400-7e15-8155-e90d2e875f66','01a17ecd-919e-7c36-9ae7-b2837b60b6e5','01a17ecd-8583-7b3a-b9eb-e484594900c9',75,1,'{}','2026-10-26 19:19:32.607'),('01a17ecd-b428-7661-a9ce-efbabe8e4952','01a17ecd-9266-7cde-9e75-0ed558a45f52','01a17ecd-8583-7b3a-b9eb-e484594900c9',82,1,'{}','2026-10-25 19:19:32.648'),('01a17ecd-b447-76ca-a31a-ae78efeba110','01a17ecd-95d6-7c1c-8b70-1469369b3134','01a17ecd-8583-7b3a-b9eb-e484594900c9',89,1,'{}','2026-10-24 19:19:32.679'),('01a17ecd-b46b-7437-9ad5-ef5daf4abfa8','01a17ecd-978a-77ad-b951-790eea963747','01a17ecd-8583-7b3a-b9eb-e484594900c9',75,1,'{}','2026-10-23 19:19:32.714'),('01a17ecd-b489-7619-a0f2-9b9493c943d1','01a17ecd-919e-7c36-9ae7-b2837b60b6e5','01a17ecd-85a0-75a8-8920-670ee2d157c8',48,0,'{}','2026-10-26 19:19:32.745'),('01a17ecd-b4ad-7270-bdf9-ed78fbb8420c','01a17ecd-9266-7cde-9e75-0ed558a45f52','01a17ecd-85a0-75a8-8920-670ee2d157c8',55,0,'{}','2026-10-25 19:19:32.781'),('01a17ecd-b4cc-72d2-bbbf-320040bca1be','01a17ecd-919e-7c36-9ae7-b2837b60b6e5','01a17ecd-85c5-712b-a049-52f2a41391e7',66,0,'{}','2026-10-26 19:19:32.812'),('01a17ecd-b4ef-72a4-9509-e66fee744bc2','01a17ecd-9266-7cde-9e75-0ed558a45f52','01a17ecd-85c5-712b-a049-52f2a41391e7',73,1,'{}','2026-10-25 19:19:32.847'),('01a17ecd-b510-7d29-bc30-8e354f18874d','01a17ecd-978a-77ad-b951-790eea963747','01a17ecd-85c5-712b-a049-52f2a41391e7',80,1,'{}','2026-10-24 19:19:32.880'),('01a17ecd-b533-790c-80b0-f12f8f2b5c94','01a17ecd-999d-7ae2-9d61-273760d7557f','01a17ecd-85c5-712b-a049-52f2a41391e7',66,0,'{}','2026-10-23 19:19:32.914'),('01a17ecd-b575-78e2-a85e-a41865f74491','01a17ecd-988a-7c1f-82c8-27fb2ebf5a62','01a17ecd-85c5-712b-a049-52f2a41391e7',73,1,'{}','2026-10-22 19:19:32.981'),('01a17ecd-b594-7dc2-a751-e00c754bbf97','01a17ecd-919e-7c36-9ae7-b2837b60b6e5','01a17ecd-8608-7b04-a206-79170aedfcc0',82,1,'{}','2026-10-26 19:19:33.012'),('01a17ecd-b5d9-7c67-a612-677d96d556e2','01a17ecd-9266-7cde-9e75-0ed558a45f52','01a17ecd-8608-7b04-a206-79170aedfcc0',89,1,'{}','2026-10-25 19:19:33.081'),('01a17ecd-b60a-70a7-9015-653026017cde','01a17ecd-93a3-761d-9fed-88a6ff6866e3','01a17ecd-8608-7b04-a206-79170aedfcc0',96,1,'{}','2026-10-24 19:19:33.130'),('01a17ecd-b635-7355-a3b7-0f5313c42727','01a17ecd-94e0-743d-a7a5-91e20f03b315','01a17ecd-8608-7b04-a206-79170aedfcc0',82,1,'{}','2026-10-23 19:19:33.172'),('01a17ecd-b655-735e-a39e-7e397aebaede','01a17ecd-95d6-7c1c-8b70-1469369b3134','01a17ecd-8608-7b04-a206-79170aedfcc0',89,1,'{}','2026-10-22 19:19:33.205'),('01a17ecd-b678-77d3-8116-392ec57fb422','01a17ecd-978a-77ad-b951-790eea963747','01a17ecd-8608-7b04-a206-79170aedfcc0',96,1,'{}','2026-10-21 19:19:33.240'),('01a17ecd-b696-7704-9ca4-9ff3d243c30e','01a17ecd-988a-7c1f-82c8-27fb2ebf5a62','01a17ecd-8608-7b04-a206-79170aedfcc0',82,1,'{}','2026-10-20 19:19:33.270'),('01a17ecd-b6ba-7f77-af9a-056bf1c394b0','01a17ecd-999d-7ae2-9d61-273760d7557f','01a17ecd-8608-7b04-a206-79170aedfcc0',89,1,'{}','2026-10-19 19:19:33.306'),('01a17ecd-b6d9-7199-be56-9d9f1af29411','01a17ecd-95d6-7c1c-8b70-1469369b3134','01a17ecd-8626-763c-9a43-80d46ed4555c',60,0,'{}','2026-10-26 19:19:33.337'),('01a17ecd-b6fd-7146-9cd4-277e4f5ce593','01a17ecd-96c2-70a6-9c90-df64b2dc9976','01a17ecd-8626-763c-9a43-80d46ed4555c',67,0,'{}','2026-10-25 19:19:33.373'),('01a17ecd-b71d-7231-ab8a-290f474c1af9','01a17ecd-978a-77ad-b951-790eea963747','01a17ecd-8626-763c-9a43-80d46ed4555c',74,1,'{}','2026-10-24 19:19:33.405'),('01a17ecd-b750-7b83-a7d0-79a062eb7706','01a17ecd-988a-7c1f-82c8-27fb2ebf5a62','01a17ecd-8660-7c11-a02e-b3a1524d338a',54,0,'{}','2026-10-26 19:19:33.456'),('01a17ecd-b76f-70da-b0e9-335ba9548187','01a17ecd-93a3-761d-9fed-88a6ff6866e3','01a17ecd-8660-7c11-a02e-b3a1524d338a',61,0,'{}','2026-10-25 19:19:33.487'),('01a17ecd-b792-781c-8c2b-950fb97d375e','01a17ecd-94e0-743d-a7a5-91e20f03b315','01a17ecd-8660-7c11-a02e-b3a1524d338a',68,0,'{}','2026-10-24 19:19:33.522'),('01a1a70a-9d8b-7bbf-af2a-d010f97f2b40','01a17ecd-94e0-743d-a7a5-91e20f03b315','01a17ecd-7c01-7f8f-be6e-16d40964911e',20,0,'{\"01a17ecd-9521-74dd-bb23-2b0c1bbfe3ba\": {\"selectedOptionIds\": [\"a\"]}, \"01a17ecd-9540-76b5-8432-bfe80747aef3\": {\"selectedOptionIds\": [\"b\"]}, \"01a17ecd-9564-77f1-a652-ab496bfa6df0\": {\"selectedOptionIds\": [\"a\", \"b\"]}, \"01a17ecd-9582-757b-ab70-d3d9b43748b8\": {\"textAnswer\": \"uniq\"}, \"01a17ecd-95b7-74f4-b212-be54a9249d16\": {\"matchingAnswers\": [{\"leftId\": \"l1\", \"rightId\": \"r2\"}, {\"leftId\": \"l2\", \"rightId\": \"r1\"}, {\"leftId\": \"l3\", \"rightId\": \"r3\"}]}}','2026-11-04 14:50:53.195');
/*!40000 ALTER TABLE `quiz_submissions` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `quizzes`
--

DROP TABLE IF EXISTS `quizzes`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `quizzes` (
  `id` char(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `lesson_id` char(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `title` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `passing_score` int(11) NOT NULL DEFAULT '70',
  PRIMARY KEY (`id`),
  KEY `quizzes_lesson_id_foreign` (`lesson_id`),
  CONSTRAINT `quizzes_lesson_id_foreign` FOREIGN KEY (`lesson_id`) REFERENCES `lessons` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `quizzes`
--

LOCK TABLES `quizzes` WRITE;
/*!40000 ALTER TABLE `quizzes` DISABLE KEYS */;
INSERT INTO `quizzes` VALUES ('01a17ecd-804f-7044-9144-54270c3178a7','01a17ecd-7ede-75d7-bde5-9c9c86cf7b0f','Проверка: HTML',70),('01a17ecd-919e-7c36-9ae7-b2837b60b6e5','01a17ecd-86c6-795c-a467-2853bcb0506a','Python: основы',70),('01a17ecd-9266-7cde-9e75-0ed558a45f52','01a17ecd-86e4-7be1-9c47-9ed3b006449b','Python: циклы и функции',70),('01a17ecd-93a3-761d-9fed-88a6ff6866e3','01a17ecd-88e9-729b-8c21-9dfe83b02f3c','JavaScript: основы',70),('01a17ecd-94e0-743d-a7a5-91e20f03b315','01a17ecd-8974-71e4-8bc5-1c6d8b222b63','React: компоненты и хуки',70),('01a17ecd-95d6-7c1c-8b70-1469369b3134','01a17ecd-8846-7b97-a945-a33410de3a88','UI/UX: композиция и цвет',70),('01a17ecd-96c2-70a6-9c90-df64b2dc9976','01a17ecd-8d30-73c8-883c-e8e14dbef102','Figma: прототипы и анимации',70),('01a17ecd-978a-77ad-b951-790eea963747','01a17ecd-8a81-7e82-9b06-71a48f84d7e4','HTML и CSS',70),('01a17ecd-988a-7c1f-82c8-27fb2ebf5a62','01a17ecd-8b2b-7c23-8c87-96a1adcbe7ff','SQL: запросы',70),('01a17ecd-999d-7ae2-9d61-273760d7557f','01a17ecd-8c4f-7e5b-9856-e338764b3064','Git и командная работа',70);
/*!40000 ALTER TABLE `quizzes` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `reviews`
--

DROP TABLE IF EXISTS `reviews`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `reviews` (
  `id` char(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `user_id` char(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `course_id` char(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `rating` tinyint(3) unsigned NOT NULL,
  `body` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `status` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'PENDING',
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `reviews_user_id_course_id_key` (`user_id`,`course_id`),
  KEY `reviews_status_created_at_idx` (`status`,`created_at`),
  KEY `reviews_course_id_foreign` (`course_id`),
  CONSTRAINT `reviews_course_id_foreign` FOREIGN KEY (`course_id`) REFERENCES `courses` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `reviews_user_id_foreign` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `reviews`
--

LOCK TABLES `reviews` WRITE;
/*!40000 ALTER TABLE `reviews` DISABLE KEYS */;
/*!40000 ALTER TABLE `reviews` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `settings`
--

DROP TABLE IF EXISTS `settings`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `settings` (
  `key` varchar(120) COLLATE utf8mb4_unicode_ci NOT NULL,
  `value` text COLLATE utf8mb4_unicode_ci,
  `updated_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `settings`
--

LOCK TABLES `settings` WRITE;
/*!40000 ALTER TABLE `settings` DISABLE KEYS */;
/*!40000 ALTER TABLE `settings` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `support_messages`
--

DROP TABLE IF EXISTS `support_messages`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `support_messages` (
  `id` char(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `ticket_id` char(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `author` varchar(10) COLLATE utf8mb4_unicode_ci NOT NULL,
  `body` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  KEY `support_messages_ticket_created_at_idx` (`ticket_id`,`created_at`),
  CONSTRAINT `support_messages_ticket_id_foreign` FOREIGN KEY (`ticket_id`) REFERENCES `support_tickets` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `support_messages`
--

LOCK TABLES `support_messages` WRITE;
/*!40000 ALTER TABLE `support_messages` DISABLE KEYS */;
/*!40000 ALTER TABLE `support_messages` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `support_tickets`
--

DROP TABLE IF EXISTS `support_tickets`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `support_tickets` (
  `id` char(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `token` varchar(64) COLLATE utf8mb4_unicode_ci NOT NULL,
  `name` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `email` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `status` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'OPEN',
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `support_tickets_token_key` (`token`),
  KEY `support_tickets_status_updated_at_idx` (`status`,`updated_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `support_tickets`
--

LOCK TABLES `support_tickets` WRITE;
/*!40000 ALTER TABLE `support_tickets` DISABLE KEYS */;
/*!40000 ALTER TABLE `support_tickets` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `users`
--

DROP TABLE IF EXISTS `users`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `users` (
  `id` char(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `email` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `password_hash` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `full_name` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `role` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'STUDENT',
  `is_2fa_enabled` tinyint(1) NOT NULL DEFAULT '0',
  `totp_secret` text COLLATE utf8mb4_unicode_ci,
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `nick` varchar(20) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `theme` varchar(10) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'auto',
  `city` varchar(60) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'Москва',
  `widgets` json DEFAULT NULL,
  `bio` text COLLATE utf8mb4_unicode_ci,
  `avatar_url` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `users_email_unique` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `users`
--

LOCK TABLES `users` WRITE;
/*!40000 ALTER TABLE `users` DISABLE KEYS */;
INSERT INTO `users` VALUES ('01a17ecd-7af7-77f0-82d8-cde3cdabeefd','admin@skillup.ru','$2y$10$OrN9fwstxHtYsuabQj7FFOiKkqJwqwIhKjtjePs/ssXCjsV0VL0Wi','Анна Администратор','ADMIN',0,NULL,'2026-10-27 19:19:18.007',NULL,'auto','Москва',NULL,NULL,NULL),('01a17ecd-7b5b-71be-a97b-9d1c8278e25f','teacher@skillup.ru','$2y$10$OrN9fwstxHtYsuabQj7FFOiKkqJwqwIhKjtjePs/ssXCjsV0VL0Wi','Иван Преподаватель','TEACHER',0,NULL,'2026-10-27 19:19:18.107',NULL,'auto','Москва',NULL,NULL,NULL),('01a17ecd-7c01-7f8f-be6e-16d40964911e','student@skillup.ru','$2y$10$OrN9fwstxHtYsuabQj7FFOiKkqJwqwIhKjtjePs/ssXCjsV0VL0Wi','Мария Студентова','STUDENT',0,NULL,'2026-10-27 19:19:18.273',NULL,'auto','Москва',NULL,NULL,NULL),('01a17ecd-84d0-7750-81ec-65a140f6b260','elena@skillup.ru','$2y$10$6W1VNS6cnkQ6WRf501YEzeldezOstDywdH/nEJidM9e3Fi3mNhE8a','Елена Миронова','TEACHER',0,NULL,'2026-10-27 19:19:20.528',NULL,'auto','Москва',NULL,NULL,NULL),('01a17ecd-853f-77fc-9825-f333655cbb4b','dmitry@skillup.ru','$2y$10$6W1VNS6cnkQ6WRf501YEzeldezOstDywdH/nEJidM9e3Fi3mNhE8a','Дмитрий Карпов','TEACHER',0,NULL,'2026-10-27 19:19:20.639',NULL,'auto','Москва',NULL,NULL,NULL),('01a17ecd-855e-7c39-a3ca-ae75996b62c2','alexander@skillup.ru','$2y$10$6W1VNS6cnkQ6WRf501YEzeldezOstDywdH/nEJidM9e3Fi3mNhE8a','Александр Громов','TEACHER',0,NULL,'2026-10-27 19:19:20.670',NULL,'auto','Москва',NULL,NULL,NULL),('01a17ecd-8583-7b3a-b9eb-e484594900c9','anna@skillup.ru','$2y$10$6W1VNS6cnkQ6WRf501YEzeldezOstDywdH/nEJidM9e3Fi3mNhE8a','Анна Орлова','STUDENT',0,NULL,'2026-10-27 19:19:20.707',NULL,'auto','Москва',NULL,NULL,NULL),('01a17ecd-85a0-75a8-8920-670ee2d157c8','denis@skillup.ru','$2y$10$6W1VNS6cnkQ6WRf501YEzeldezOstDywdH/nEJidM9e3Fi3mNhE8a','Денис Кротов','STUDENT',0,NULL,'2026-10-27 19:19:20.736',NULL,'auto','Москва',NULL,NULL,NULL),('01a17ecd-85c5-712b-a049-52f2a41391e7','lena@skillup.ru','$2y$10$6W1VNS6cnkQ6WRf501YEzeldezOstDywdH/nEJidM9e3Fi3mNhE8a','Лена Ким','STUDENT',0,NULL,'2026-10-27 19:19:20.773',NULL,'auto','Москва',NULL,NULL,NULL),('01a17ecd-85e3-7a46-9e36-19f92d49b703','artem@skillup.ru','$2y$10$6W1VNS6cnkQ6WRf501YEzeldezOstDywdH/nEJidM9e3Fi3mNhE8a','Артём Беляев','STUDENT',0,NULL,'2026-10-27 19:19:20.803',NULL,'auto','Москва',NULL,NULL,NULL),('01a17ecd-8608-7b04-a206-79170aedfcc0','sofia@skillup.ru','$2y$10$6W1VNS6cnkQ6WRf501YEzeldezOstDywdH/nEJidM9e3Fi3mNhE8a','София Новак','STUDENT',0,NULL,'2026-10-27 19:19:20.840',NULL,'auto','Москва',NULL,NULL,NULL),('01a17ecd-8626-763c-9a43-80d46ed4555c','alina@skillup.ru','$2y$10$6W1VNS6cnkQ6WRf501YEzeldezOstDywdH/nEJidM9e3Fi3mNhE8a','Алина Тарасова','STUDENT',0,NULL,'2026-10-27 19:19:20.870',NULL,'auto','Москва',NULL,NULL,NULL),('01a17ecd-8660-7c11-a02e-b3a1524d338a','maxim@skillup.ru','$2y$10$6W1VNS6cnkQ6WRf501YEzeldezOstDywdH/nEJidM9e3Fi3mNhE8a','Максим Рябов','STUDENT',0,NULL,'2026-10-27 19:19:20.928',NULL,'auto','Москва',NULL,NULL,NULL),('01a191c2-bdbd-7029-87b7-4c3158f8e7df','student1@skillup.ru','$2y$10$Ky2wjeajBWzDq7A7PcrnheXJJZcZ/Li49r5A5/LmjTgKMQCPPJFGe','main','STUDENT',0,NULL,'2026-10-31 11:40:21.309',NULL,'auto','Москва',NULL,NULL,NULL);
/*!40000 ALTER TABLE `users` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `video_keys`
--

DROP TABLE IF EXISTS `video_keys`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `video_keys` (
  `id` char(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `lesson_id` char(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `key_hex` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  KEY `video_keys_lesson_id_foreign` (`lesson_id`),
  CONSTRAINT `video_keys_lesson_id_foreign` FOREIGN KEY (`lesson_id`) REFERENCES `lessons` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `video_keys`
--

LOCK TABLES `video_keys` WRITE;
/*!40000 ALTER TABLE `video_keys` DISABLE KEYS */;
/*!40000 ALTER TABLE `video_keys` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `webinar_attendance`
--

DROP TABLE IF EXISTS `webinar_attendance`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `webinar_attendance` (
  `id` char(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `webinar_id` char(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `user_id` char(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `joined_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `last_seen_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `left_at` datetime(3) DEFAULT NULL,
  `duration_sec` int(11) NOT NULL DEFAULT '0',
  PRIMARY KEY (`id`),
  KEY `webinar_attendance_webinar_id_idx` (`webinar_id`),
  KEY `webinar_attendance_user_id_foreign` (`user_id`),
  KEY `webinar_attendance_webinar_user_joined_idx` (`webinar_id`,`user_id`,`joined_at`),
  KEY `webinar_attendance_webinar_left_seen_idx` (`webinar_id`,`left_at`,`last_seen_at`),
  CONSTRAINT `webinar_attendance_user_id_foreign` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `webinar_attendance_webinar_id_foreign` FOREIGN KEY (`webinar_id`) REFERENCES `webinars` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `webinar_attendance`
--

LOCK TABLES `webinar_attendance` WRITE;
/*!40000 ALTER TABLE `webinar_attendance` DISABLE KEYS */;
INSERT INTO `webinar_attendance` VALUES ('01a197fb-dc09-7228-8576-ba94bf5768d7','01a17ecd-9c8b-784c-aad3-8b25aff360b0','01a17ecd-7c01-7f8f-be6e-16d40964911e','2026-11-01 16:40:27.860','2026-11-01 16:40:36.085','2026-11-01 16:40:36.085',0),('01a19d2b-2b9e-7cd7-8e79-55f35b198137','01a17ecd-9bcc-7701-b25e-a826ca570e4e','01a17ecd-7c01-7f8f-be6e-16d40964911e','2026-11-02 16:50:14.481','2026-11-02 16:50:18.928','2026-11-02 16:50:18.928',0),('01a1a709-86e5-7a81-aa9c-5433aceadca2','01a17ecd-9d96-77df-b845-eb2ca9a7e24b','01a17ecd-7c01-7f8f-be6e-16d40964911e','2026-11-04 14:49:41.846','2026-11-04 14:49:43.817','2026-11-04 14:49:43.817',0),('01a1cb0d-a9fb-7db1-aa23-5d2a1196cd74','01a17ecd-83f6-7bc9-9b36-778db07b94c0','01a17ecd-7b5b-71be-a97b-9d1c8278e25f','2026-11-11 14:40:32.744','2026-11-11 15:04:56.643','2026-11-11 15:04:56.643',0),('01a1cb18-8c4e-704b-a3a1-52b34e166a0b','01a17ecd-9c0e-7c74-8925-34d41815c3eb','01a17ecd-7c01-7f8f-be6e-16d40964911e','2026-11-11 14:52:26.061','2026-11-11 14:52:38.214','2026-11-11 14:52:38.214',0),('01a1cb18-e1f5-78e7-a267-73ef0767ea0c','01a17ecd-83f6-7bc9-9b36-778db07b94c0','01a17ecd-7c01-7f8f-be6e-16d40964911e','2026-11-11 14:52:47.987','2026-11-11 15:01:55.260',NULL,0);
/*!40000 ALTER TABLE `webinar_attendance` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `webinar_chat_flags`
--

DROP TABLE IF EXISTS `webinar_chat_flags`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `webinar_chat_flags` (
  `id` char(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `webinar_id` char(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `kind` varchar(10) COLLATE utf8mb4_unicode_ci NOT NULL,
  `target` varchar(80) COLLATE utf8mb4_unicode_ci NOT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `webinar_chat_flags_unique` (`webinar_id`,`kind`,`target`),
  CONSTRAINT `webinar_chat_flags_webinar_id_foreign` FOREIGN KEY (`webinar_id`) REFERENCES `webinars` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `webinar_chat_flags`
--

LOCK TABLES `webinar_chat_flags` WRITE;
/*!40000 ALTER TABLE `webinar_chat_flags` DISABLE KEYS */;
/*!40000 ALTER TABLE `webinar_chat_flags` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `webinar_messages`
--

DROP TABLE IF EXISTS `webinar_messages`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `webinar_messages` (
  `id` char(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `webinar_id` char(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `user_id` char(36) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `author_name` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `role` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'STUDENT',
  `text` mediumtext COLLATE utf8mb4_unicode_ci NOT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `deleted_at` datetime(3) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `webinar_messages_webinar_id_created_at_idx` (`webinar_id`,`created_at`),
  CONSTRAINT `webinar_messages_webinar_id_foreign` FOREIGN KEY (`webinar_id`) REFERENCES `webinars` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `webinar_messages`
--

LOCK TABLES `webinar_messages` WRITE;
/*!40000 ALTER TABLE `webinar_messages` DISABLE KEYS */;
INSERT INTO `webinar_messages` VALUES ('01a17ed3-1977-7338-98b1-a0fe89e36b15','01a17ecd-9d11-726e-aaec-fac233a7356a','01a17ecd-7c01-7f8f-be6e-16d40964911e','Мария Студентова','STUDENT','привет из Open Server','2026-10-27 19:25:26.263',NULL);
/*!40000 ALTER TABLE `webinar_messages` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `webinar_poll_votes`
--

DROP TABLE IF EXISTS `webinar_poll_votes`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `webinar_poll_votes` (
  `id` char(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `webinar_id` char(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `user_id` char(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `option_index` int(11) NOT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `webinar_poll_votes_webinar_id_user_id_key` (`webinar_id`,`user_id`),
  KEY `webinar_poll_votes_user_id_foreign` (`user_id`),
  CONSTRAINT `webinar_poll_votes_user_id_foreign` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `webinar_poll_votes_webinar_id_foreign` FOREIGN KEY (`webinar_id`) REFERENCES `webinars` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `webinar_poll_votes`
--

LOCK TABLES `webinar_poll_votes` WRITE;
/*!40000 ALTER TABLE `webinar_poll_votes` DISABLE KEYS */;
/*!40000 ALTER TABLE `webinar_poll_votes` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `webinars`
--

DROP TABLE IF EXISTS `webinars`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `webinars` (
  `id` char(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `course_id` char(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `teacher_id` char(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `title` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `room_name` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL,
  `start_time` datetime(3) NOT NULL,
  `end_time` datetime(3) NOT NULL,
  `is_live` tinyint(1) NOT NULL DEFAULT '0',
  `recording_s3_key` varchar(512) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `webinars_room_name_key` (`room_name`),
  KEY `webinars_course_id_foreign` (`course_id`),
  KEY `webinars_teacher_id_foreign` (`teacher_id`),
  CONSTRAINT `webinars_course_id_foreign` FOREIGN KEY (`course_id`) REFERENCES `courses` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `webinars_teacher_id_foreign` FOREIGN KEY (`teacher_id`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `webinars`
--

LOCK TABLES `webinars` WRITE;
/*!40000 ALTER TABLE `webinars` DISABLE KEYS */;
INSERT INTO `webinars` VALUES ('01a17ecd-83f6-7bc9-9b36-778db07b94c0','01a17ecd-7e34-79e8-97ea-aa7c04cc0998','01a17ecd-7b5b-71be-a97b-9d1c8278e25f','Живой разбор домашних заданий','skillup-live-html','2026-10-28 19:19:20.297','2026-10-28 20:49:20.297',0,NULL),('01a17ecd-9bcc-7701-b25e-a826ca570e4e','01a17ecd-8685-75bd-812c-3157919d98f3','01a17ecd-7b5b-71be-a97b-9d1c8278e25f','Разбор домашних заданий по Python','skillup-u1','2026-10-27 16:00:00.000','2026-10-27 17:00:00.000',0,NULL),('01a17ecd-9bef-7126-b4e7-b121c6410b55','01a17ecd-88a7-7a05-80f5-52a7d80c68ad','01a17ecd-853f-77fc-9825-f333655cbb4b','React: хуки на практике','skillup-u2','2026-10-29 15:30:00.000','2026-10-29 16:45:00.000',0,NULL),('01a17ecd-9c0e-7c74-8925-34d41815c3eb','01a17ecd-8c93-770b-a5fc-e7d9aab76602','01a17ecd-84d0-7750-81ec-65a140f6b260','Figma: микроанимации со Smart animate','skillup-u3','2026-10-31 16:00:00.000','2026-10-31 17:00:00.000',0,NULL),('01a17ecd-9c32-703c-a1f6-c88fbdb3c957','01a17ecd-8ac6-75ce-818b-6190785945c5','01a17ecd-855e-7c39-a3ca-ae75996b62c2','SQL: JOIN без боли','skillup-u4','2026-11-03 15:00:00.000','2026-11-03 16:00:00.000',0,NULL),('01a17ecd-9c5e-7a7c-8d1c-b1e20d6e2800','01a17ecd-8bb2-7f12-81cb-ac0b8179f66c','01a17ecd-853f-77fc-9825-f333655cbb4b','Git: командный процесс и ревью','skillup-u5','2026-11-05 16:30:00.000','2026-11-05 17:30:00.000',0,NULL),('01a17ecd-9c8b-784c-aad3-8b25aff360b0','01a17ecd-7e34-79e8-97ea-aa7c04cc0998','01a17ecd-7b5b-71be-a97b-9d1c8278e25f','Встреча с выпускниками: первая работа в IT','skillup-u6','2026-11-09 09:00:00.000','2026-11-09 10:30:00.000',0,NULL),('01a17ecd-9caf-7e93-90a2-0bbbd959c0f4','01a17ecd-8685-75bd-812c-3157919d98f3','01a17ecd-7b5b-71be-a97b-9d1c8278e25f','Python: функции и области видимости','skillup-a1','2026-10-25 16:00:00.000','2026-10-25 16:58:00.000',0,NULL),('01a17ecd-9cce-7f55-9b94-c642f0dd70f2','01a17ecd-87d8-7a4a-bcb0-beb66ddede9e','01a17ecd-84d0-7750-81ec-65a140f6b260','Композиция интерфейса: с чего начать','skillup-a2','2026-10-23 15:30:00.000','2026-10-23 16:34:00.000',0,NULL),('01a17ecd-9cf2-7c91-9a9b-6f3655f8e030','01a17ecd-88a7-7a05-80f5-52a7d80c68ad','01a17ecd-853f-77fc-9825-f333655cbb4b','Введение в React: компоненты','skillup-a3','2026-10-21 16:00:00.000','2026-10-21 17:12:00.000',0,NULL),('01a17ecd-9d11-726e-aaec-fac233a7356a','01a17ecd-89e8-7400-bd83-4d491739130e','01a17ecd-853f-77fc-9825-f333655cbb4b','Адаптивная вёрстка за 60 минут','skillup-a4','2026-10-18 15:00:00.000','2026-10-18 16:01:00.000',0,NULL),('01a17ecd-9d35-7cb4-beac-494ea7eefd75','01a17ecd-87d8-7a4a-bcb0-beb66ddede9e','01a17ecd-84d0-7750-81ec-65a140f6b260','Цвет и контраст: доступный дизайн','skillup-a5','2026-10-15 16:00:00.000','2026-10-15 16:55:00.000',0,NULL),('01a17ecd-9d53-7a56-8ef8-3860ba36f4c6','01a17ecd-8bb2-7f12-81cb-ac0b8179f66c','01a17ecd-853f-77fc-9825-f333655cbb4b','Git для начинающих','skillup-a6','2026-10-12 15:30:00.000','2026-10-12 16:28:00.000',0,NULL),('01a17ecd-9d77-795f-b23e-728909b4717e','01a17ecd-8ac6-75ce-818b-6190785945c5','01a17ecd-855e-7c39-a3ca-ae75996b62c2','Основы SQL: первые запросы','skillup-a7','2026-10-09 16:00:00.000','2026-10-09 17:02:00.000',0,NULL),('01a17ecd-9d96-77df-b845-eb2ca9a7e24b','01a17ecd-7e34-79e8-97ea-aa7c04cc0998','01a17ecd-7b5b-71be-a97b-9d1c8278e25f','Как собрать портфолио новичку','skillup-a8','2026-10-06 09:00:00.000','2026-10-06 10:20:00.000',0,NULL);
/*!40000 ALTER TABLE `webinars` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping routines for database 'skillup'
--
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-11-26 22:39:35
