INSERT IGNORE INTO profiles (id,full_name,phone,role,language,village)
VALUES
  ('00000000-0000-4000-8000-000000000001','Sample Tubewell Owner',NULL,'owner','en','Khatauli'),
  ('00000000-0000-4000-8000-000000000002','Sample Farmer',NULL,'farmer','en','Khatauli'),
  ('00000000-0000-4000-8000-000000000003','Sample Administrator',NULL,'administrator','en','Khatauli');

INSERT IGNORE INTO tubewells (id,owner_id,name,village,address,joining_code,is_active)
VALUES ('00000000-0000-4000-8000-000000000010','00000000-0000-4000-8000-000000000001',
  'Sample Green Fields Tubewell','Khatauli','Development seed record','JALSEED01',TRUE);

INSERT IGNORE INTO farmer_tubewells (id,farmer_id,tubewell_id,status)
VALUES ('00000000-0000-4000-8000-000000000020','00000000-0000-4000-8000-000000000002',
  '00000000-0000-4000-8000-000000000010','connected');

INSERT IGNORE INTO pricing_rules (id,tubewell_id,pricing_type,rate,rate_unit,is_active)
VALUES ('00000000-0000-4000-8000-000000000030','00000000-0000-4000-8000-000000000010','hourly',650,'hour',TRUE);

INSERT IGNORE INTO availability_slots (id,tubewell_id,slot_date,start_time,end_time,capacity,is_available)
VALUES ('00000000-0000-4000-8000-000000000040','00000000-0000-4000-8000-000000000010',
  DATE_ADD(CURDATE(),INTERVAL 1 DAY),'06:00:00','08:00:00',1,TRUE);

INSERT IGNORE INTO bookings
  (id,farmer_id,tubewell_id,slot_id,requested_date,requested_start_time,requested_end_time,status,estimated_amount,pricing_type,pricing_rate)
VALUES
  ('00000000-0000-4000-8000-000000000050','00000000-0000-4000-8000-000000000002',
   '00000000-0000-4000-8000-000000000010','00000000-0000-4000-8000-000000000040',
   DATE_ADD(CURDATE(),INTERVAL 1 DAY),'06:00:00','08:00:00','pending',1300,'hourly',650);

INSERT IGNORE INTO notifications (id,user_id,title,message,is_read)
VALUES
  ('00000000-0000-4000-8000-000000000060','00000000-0000-4000-8000-000000000001',
   'Development sample data','Sample records were added to the Jalaccess development database.',FALSE),
  ('00000000-0000-4000-8000-000000000061','00000000-0000-4000-8000-000000000002',
   'Sample booking','A sample booking is waiting for the tubewell owner.',FALSE);
