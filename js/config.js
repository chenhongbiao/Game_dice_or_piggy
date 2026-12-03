// Shared ranking and play counter (Supabase).
// The publishable key is meant to be public: the database only lets it read
// scores and counters, add a score for today, and bump a counter
// (see supabase/schema.sql). Never put a secret key in this repository.
// Leave url empty to run the game without the online parts.
window.DP_CONFIG = {
  url: "https://cpqpjsifydbvfupgchcb.supabase.co",
  key: "sb_publishable_l84ja2OaeruZUo_Xtv2lWA_23J7h7Qz",
};
