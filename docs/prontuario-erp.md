# Prontuários do ERP no Portal Médico

Na compilação clínica, `VITE_PRONTUARIO_ERP=true` habilita o acesso em `/medico/prontuarios` e o atalho no Portal Médico. Em modo demonstração, a integração fica desabilitada. A sessão do usuário precisa ser emitida pelo Auth do ERP. Valide essa condição no ambiente de homologação antes de habilitar o recurso. O Core encaminha o token da sessão ativa, sem armazenar credenciais adicionais.

O proxy do frontend deve encaminhar `/resumo-api/` ao motor interno do ERP, mantendo a mesma origem HTTPS, removendo o prefixo `/resumo-api` e omitindo URLs e corpos clínicos dos registros. O serviço precisa ter a migration 0096 e a rota de leitura do prontuário. Buscas usam o corpo do POST, e todas as leituras clínicas ocorrem com o token individual, sem cache. Permissões, vínculo com o paciente e auditoria ficam no ERP.

Na homologação, use um médico e um paciente fictícios com vínculo na agenda. Valide a busca por nome, a abertura de `resumo.v1`, a aba Prontuário e a paginação. Repita com outro médico e confirme que o paciente não aparece na busca e que o ERP recusa acesso direto às duas rotas clínicas.
