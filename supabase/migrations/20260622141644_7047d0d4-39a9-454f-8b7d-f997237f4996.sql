
CREATE POLICY "auth read documents bucket" ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'documents');
CREATE POLICY "auth upload documents bucket" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'documents');
CREATE POLICY "auth update documents bucket" ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = 'documents') WITH CHECK (bucket_id = 'documents');
CREATE POLICY "auth delete documents bucket" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'documents');
