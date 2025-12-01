module.exports = (sequelize, Sequelize) => {
    const Notificacao = sequelize.define("notificacao", {
      tipo: {
        type: Sequelize.STRING,
        allowNull: false 
        // Ex: 'AMIZADE', 'MENSAGEM', 'VAGA_COMPATIVEL', 'CANDIDATURA_RECEBIDA'
      },
      conteudo: {
        type: Sequelize.STRING, // Texto da notificação
        allowNull: false
      },
      link: {
        type: Sequelize.STRING // Link para onde o clique leva (ex: '/projeto/5')
      },
      lida: {
        type: Sequelize.BOOLEAN,
        defaultValue: false
      }
      // usuarioId (quem recebe) será criado pela associação
    });
    return Notificacao;
};