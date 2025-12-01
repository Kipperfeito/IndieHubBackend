module.exports = (sequelize, Sequelize) => {
    const Candidatura = sequelize.define("candidatura", {
      status: {
        type: Sequelize.STRING,
        defaultValue: "pendente" // pendente, aprovado, rejeitado
      },
      mensagem: { 
        type: Sequelize.TEXT
      }
    });
    return Candidatura;
};