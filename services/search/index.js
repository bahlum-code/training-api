const { User, Specialty, DoctorBilling, DoctorAvailability } = require("../../models");
const { Op } = require("sequelize");

/**
 * Search doctors by firstName, lastName, or specialtyName
 * @param {string} query - Search query string
 * @returns {object} - Object with total count and results array
 */
const searchDoctors = async (query) => {
  try {
    const searchTerm = query.trim();

    // Search for doctors by firstName, lastName, OR specialtyName
    // Using a more efficient approach with Sequelize's $or
    const doctors = await User.findAll({
      where: {
        role: "Doctor",
        [Op.or]: [
          // Search by firstName (case-insensitive for MySQL with LIKE)
          { firstName: { [Op.like]: `%${searchTerm}%` } },
          // Search by lastName (case-insensitive for MySQL with LIKE)
          { lastName: { [Op.like]: `%${searchTerm}%` } },
          // Search by specialty name (will be matched through include)
          { "$Specialty.specialtyName$": { [Op.like]: `%${searchTerm}%` } },
        ],
      },
      include: [
        {
          model: Specialty,
          attributes: ["id", "specialtyName", "specialtyDescription"],
          required: false, // LEFT JOIN - allow doctors without specialty
        },
        {
          model: DoctorBilling,
          attributes: ["id", "totalAmount"],
          required: false,
        },
        {
          model: DoctorAvailability,
          attributes: ["id", "dayOfWeek", "startTime", "endTime"],
          required: false,
        },
      ],
    });

    // Format results
    const results = doctors.map((doctor) => {
      const plainDoctor = doctor.toJSON();

      return {
        id: plainDoctor.id,
        firstName: plainDoctor.firstName,
        lastName: plainDoctor.lastName,
        specialty: plainDoctor.Specialty
          ? plainDoctor.Specialty.specialtyName
          : null,
        address: plainDoctor.clinicAddress || null,
        phoneNumber: plainDoctor.phoneNumber || null,
        // Note: DoctorBilling association needs to be fixed in the model
        billing: plainDoctor.DoctorBillings && plainDoctor.DoctorBillings.length > 0
          ? {
              cost: plainDoctor.DoctorBillings[0].totalAmount,
              currency: "MXN",
            }
          : null,
        availabilities: plainDoctor.DoctorAvailabilities
          ? plainDoctor.DoctorAvailabilities.map((availability) => ({
              day: availability.dayOfWeek,
              startTime: availability.startTime,
              endTime: availability.endTime,
            }))
          : [],
      };
    });

    return {
      total: results.length,
      results,
    };
  } catch (error) {
    console.error("Error searching doctors:", error);
    throw new Error("Error searching doctors: " + error.message);
  }
};

module.exports = {
  searchDoctors,
};
