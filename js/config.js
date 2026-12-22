/* Configuration du système d'amis (Supabase).
   Laissez vide pour désactiver la fonctionnalité. Voir README > "Activer le système d'amis".
   La clé "anon" (ou "publishable") est publique par conception : la sécurité repose sur les règles RLS de supabase/schema.sql. */
window.PITWALL_CONFIG = {
  supabaseUrl: 'https://joxzftygrcfzifkuaqyh.supabase.co',
  supabaseAnonKey: 'sb_publishable_6bbEbqms-mqwGfzr8-o8Kw_nFiw8yu2',
  // clé publique des rappels (la clé privée est un secret du dépôt GitHub : VAPID_PRIVATE_KEY)
  pushKey: 'BBZ1jnX3WW5jCYqZ6MVHnWDxnf25eXUj5RYCh73iXMn39rmAOs7XdpqPpEO15FCkuO_W_prgnrP4vKw9MXX2BWM',
};
