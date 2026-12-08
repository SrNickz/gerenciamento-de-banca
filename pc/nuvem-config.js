/* Controle de Banca · configuração da nuvem da BANCA PÚBLICA (começa zerada).
   Use um projeto do Supabase SEPARADO do seu pessoal. Nunca coloque aqui o url/chave do site pessoal.
   Passo a passo: documentacao\GUIA_BANCA_PUBLICA.md. Depois de preencher, rode python build.py.
   (Se um dia quiser o público SEM login, com dados só no aparelho, troque para local:true.)
   NUNCA coloque aqui a chave "secret" nem a "service_role". */
window.BANCA_NUVEM={
 url:'https://bvowdphimbspweoqdrvb.supabase.co',            // Project URL do Supabase PÚBLICO, ex.: https://xxxx.supabase.co
 chave:'sb_publishable_DDFJZG8yr2K3fDUnBnwkgA_qQbZA2WY',          // sb_publishable_... do Supabase PÚBLICO
 dominio:'banca.app',
 cadastro:true,     // público: qualquer pessoa cria conta com usuário e senha
 recuperacao:true,  // código de recuperação de senha (precisa do supabase_publico.sql)
 local:false,
 nome:'Controle de Banca'
};
