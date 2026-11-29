-- Fictional seed data for the SehatSaathi demo. Idempotent: truncates then reloads.
truncate table alerts, calls, medications, patients, caregivers restart identity cascade;

insert into caregivers (id, name, role, phone, email, languages) values
  ('11111111-1111-4111-8111-111111111111', 'Meera Nair', 'Community health worker', '+91 98470 22110', 'meera.nair@sehatsaathi.demo', array['Malayalam', 'Hindi', 'English']),
  ('22222222-2222-4222-8222-222222222222', 'Arjun Pillai', 'Field nurse', '+91 98470 55123', 'arjun.pillai@sehatsaathi.demo', array['Malayalam', 'Tamil', 'English']);

insert into patients (id, full_name, age, gender, village, phone, language, caregiver_id, relationship, caregiver_phone, conditions, status, notes, created_at) values
  ('a0000000-0000-4000-8000-000000000001', 'Ramesh Kumar', 72, 'male', 'Vengola, Ernakulam', '+91 90480 11223', 'Malayalam', '11111111-1111-4111-8111-111111111111', 'Daughter', '+91 90480 99311', array['Type 2 diabetes', 'Hypertension'], 'attention', 'Lives with his daughter. Walks to the temple every morning.', now() - interval '14 days'),
  ('a0000000-0000-4000-8000-000000000002', 'Lakshmi Menon', 68, 'female', 'Cheranallur', '+91 98470 44551', 'Malayalam', '11111111-1111-4111-8111-111111111111', 'Son', '+91 98470 77210', array['Arthritis', 'Vitamin D deficiency'], 'stable', 'Prefers calls after 9 am, before her morning walk.', now() - interval '12 days'),
  ('a0000000-0000-4000-8000-000000000003', 'Savitri Devi', 81, 'female', 'Kuthuparamba', '+91 97440 30012', 'Hindi', '22222222-2222-4222-8222-222222222222', 'Grandson', '+91 97440 88120', array['COPD', 'Mild cognitive impairment'], 'critical', 'Short of breath on stairs. Family checks in twice a day.', now() - interval '9 days'),
  ('a0000000-0000-4000-8000-000000000004', 'Joseph Varghese', 76, 'male', 'Pala', '+91 94460 77441', 'Tamil', '11111111-1111-4111-8111-111111111111', 'Wife', '+91 94460 77442', array['Coronary artery disease'], 'stable', 'Hearing aid in the left ear only.', now() - interval '8 days'),
  ('a0000000-0000-4000-8000-000000000005', 'Fatima Beevi', 65, 'female', 'Aluva', '+91 90370 61234', 'Hindi', '22222222-2222-4222-8222-222222222222', 'Daughter', '+91 90370 61235', array['Type 2 diabetes'], 'attention', 'Fasting sugar has been high three days running.', now() - interval '6 days'),
  ('a0000000-0000-4000-8000-000000000006', 'Gopal Krishnan', 58, 'male', 'Thrippunithura', '+91 98950 12345', 'Malayalam', '11111111-1111-4111-8111-111111111111', 'Brother', '+91 98950 12346', array['Post-surgery recovery'], 'stable', 'Knee replacement 5 weeks ago, physiotherapy twice a week.', now() - interval '5 days'),
  ('a0000000-0000-4000-8000-000000000007', 'Anandi Iyer', 74, 'female', 'Kalamassery', '+91 99950 33119', 'Tamil', '22222222-2222-4222-8222-222222222222', 'Daughter', '+91 99950 33120', array['Hypertension'], 'stable', 'Recently widowed, check on mood during calls.', now() - interval '3 days'),
  ('a0000000-0000-4000-8000-000000000008', 'Devaki Amma', 88, 'female', 'North Paravur', '+91 94950 88231', 'Malayalam', '11111111-1111-4111-8111-111111111111', 'Granddaughter', '+91 94950 88232', array['Osteoporosis', 'Hypertension'], 'stable', 'Bed-bound. Needs a copy of the call summary on her phone.', now() - interval '2 days');

insert into medications (patient_id, name, dosage, frequency, reminder_times, prescribed_by, verified, notes) values
  ('a0000000-0000-4000-8000-000000000001', 'Metformin', '500 mg', 'Twice daily', array['08:00', '20:00'], 'Dr. Anu Mency, Ernakulam GH', true, 'Take after food.'),
  ('a0000000-0000-4000-8000-000000000001', 'Amlodipine', '5 mg', 'Once daily', array['08:00'], 'Dr. Anu Mency, Ernakulam GH', true, null),
  ('a0000000-0000-4000-8000-000000000002', 'Aceclofenac', '100 mg', 'Once daily', array['13:00'], 'Dr. Suresh Babu, Cheranallur PHC', true, 'Stop if stomach pain.'),
  ('a0000000-0000-4000-8000-000000000003', 'Tiotropium inhaler', '18 mcg', 'Once daily', array['08:00'], 'Dr. K. Vijayakumar, Kuthuparamba', true, 'Two puffs, rinse mouth after.'),
  ('a0000000-0000-4000-8000-000000000003', 'Prednisolone', '5 mg', 'Once daily', array['08:00'], 'Dr. K. Vijayakumar, Kuthuparamba', false, 'Awaiting clinician confirmation of the taper.'),
  ('a0000000-0000-4000-8000-000000000005', 'Metformin', '1000 mg', 'Once daily', array['20:00'], 'Dr. Rehana Salam, Aluva PHC', true, null),
  ('a0000000-0000-4000-8000-000000000006', 'Paracetamol', '650 mg', 'As needed', array['14:00'], 'Dr. Suresh Babu, Cheranallur PHC', true, 'Maximum three times a day.'),
  ('a0000000-0000-4000-8000-000000000007', 'Telmisartan', '40 mg', 'Once daily', array['09:00'], 'Dr. Anu Mency, Ernakulam GH', true, null);

insert into calls (patient_id, scheduled_for, completed_at, duration_seconds, language, outcome, transcript, summary, follow_up) values
  ('a0000000-0000-4000-8000-000000000001', now() - interval '40 minutes', now() - interval '38 minutes', 168, 'Malayalam', 'completed',
   '[{"speaker":"assistant","text":"Good morning Ramesh ji. Did you take your diabetes tablet after breakfast?"},{"speaker":"patient","text":"I took one in the morning but I forgot the night one yesterday."},{"speaker":"assistant","text":"Thank you for telling me. I will tell Meera to check the evening dose with you."},{"speaker":"patient","text":"Yes, please tell her. Also my knee is hurting today."}]'::jsonb,
   'Missed yesterday''s evening Metformin. Reported knee pain.', 'Caregiver to review evening dose with patient'),
  ('a0000000-0000-4000-8000-000000000003', now() - interval '2 hours', now() - interval '115 minutes', 214, 'Hindi', 'completed',
   '[{"speaker":"assistant","text":"Namaste Savitri ji. How is your breathing today?"},{"speaker":"patient","text":"I climbed the stairs and had to stop twice. Not good."},{"speaker":"assistant","text":"I am sorry to hear that. I am alerting your health worker now."}]'::jsonb,
   'Breathlessness on stairs, worse than last week.', 'Escalated to field nurse'),
  ('a0000000-0000-4000-8000-000000000005', now() - interval '3 hours', null, null, 'Hindi', 'unanswered',
   '[]'::jsonb, null, null),
  ('a0000000-0000-4000-8000-000000000002', now() - interval '5 hours', now() - interval '295 minutes', 142, 'Malayalam', 'completed',
   '[{"speaker":"assistant","text":"Lakshmi ji, did you take the pain tablet after lunch?"},{"speaker":"patient","text":"Yes, I took it. The knee is better than yesterday."}]'::jsonb,
   'Medication taken, reduced joint pain.', 'Routine check tomorrow'),
  ('a0000000-0000-4000-8000-000000000004', now() - interval '6 hours', now() - interval '359 minutes', 96, 'Tamil', 'completed',
   '[{"speaker":"assistant","text":"Joseph sir, how is the chest pain today?"},{"speaker":"patient","text":"No pain today. I walked to the church."}]'::jsonb,
   'No chest pain, walked 800 m without discomfort.', 'Scheduled for tomorrow morning'),
  ('a0000000-0000-4000-8000-000000000007', now() - interval '26 hours', null, null, 'Tamil', 'failed',
   '[]'::jsonb, null, null),
  ('a0000000-0000-4000-8000-000000000008', now() + interval '3 hours', null, null, 'Malayalam', 'scheduled',
   '[]'::jsonb, null, null),
  ('a0000000-0000-4000-8000-000000000006', now() + interval '6 hours', null, null, 'Malayalam', 'scheduled',
   '[]'::jsonb, null, null);

insert into alerts (patient_id, reason, detail, priority, assigned_to, status, created_at) values
  ('a0000000-0000-4000-8000-000000000003', 'Breathing trouble reported on call', 'Said she had to stop twice on the stairs. Worse than last week.', 'high', '22222222-2222-4222-8222-222222222222', 'open', now() - interval '2 hours'),
  ('a0000000-0000-4000-8000-000000000001', 'Evening dose possibly missed', 'Patient said he forgot yesterday''s night Metformin.', 'medium', '11111111-1111-4111-8111-111111111111', 'acknowledged', now() - interval '38 minutes'),
  ('a0000000-0000-4000-8000-000000000005', 'Call unanswered twice', 'Calls at 8 am and 11 am were not picked up.', 'medium', '22222222-2222-4222-8222-222222222222', 'open', now() - interval '3 hours'),
  ('a0000000-0000-4000-8000-000000000007', 'Call failed to connect', 'Line busy or switched off during the medication reminder.', 'low', '22222222-2222-4222-8222-222222222222', 'open', now() - interval '26 hours');
