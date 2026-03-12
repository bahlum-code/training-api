const { Op } = require("sequelize");
const { User, Specialty, DoctorAvailability, DoctorBilling } = require("../../models");

const searchDoctors = async (query) => {
  try {
    const results = await User.findAll({
      where: {
        role: "Doctor",
        [Op.or]: [
          { firstName: { [Op.like]: `%${query}%` } },
          { lastName: { [Op.like]: `%${query}%` } },
          { specialty: { [Op.like]: `%${query}%` } },
        ],
      },
      include: [
        {
          model: Specialty,
          attributes: ["specialtyName", "specialtyDescription"],
        },
        {
          model: DoctorAvailability,
          as: "DoctorAvailabilities",
          attributes: ["dayOfWeek", "startTime", "endTime", "isAvailable"],
        },
        {
          model: DoctorBilling,
          as: "DoctorBillings",
          attributes: ["totalAmount"],
        },
      ],
      attributes: [
        "id",
        "firstName",
        "lastName",
        "email",
        "phoneNumber",
        "specialty",
        "licenseNumber",
        "clinicAddress",
        "specialtyId",
      ],
    });

    return results;
  } catch (error) {
    throw new Error("Error searching doctors: " + error.message);
  }
};

module.exports = {
  searchDoctors,
};
