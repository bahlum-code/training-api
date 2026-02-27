
const { User, Specialty, DoctorAvailability, DoctorBilling } = require('../../models');
const { Op } = require('sequelize');

const searchDoctors = async (query) => {
  try {
    const doctors = await User.findAll({
      subQuery: false,
      where: {
        role: 'Doctor',
        [Op.or]: [
          { firstName: { [Op.like]: `%${query}%` } },
          { lastName: { [Op.like]: `%${query}%` } },
          { '$Specialty.specialtyName$': { [Op.like]: `%${query}%` } }
        ]
      },
      include: [
        {
          model: Specialty,
          foreignKey: 'specialtyId',
          required: false
        },
        {
          model: DoctorAvailability,
          foreignKey: 'doctorId',
          required: false
        },
        {
          model: DoctorBilling,
          foreignKey: 'doctorId',
          required: false
        }
      ],
      attributes: { exclude: ['password'] }
    });

    return doctors;

  } catch (error) {
    throw new Error(`Error en búsqueda: ${error.message}`);
  }
};

module.exports = { searchDoctors };