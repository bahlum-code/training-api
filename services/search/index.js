const { Op } = require("sequelize");
const {
    User,
    Specialty,
    DoctorAvailability,
    DoctorBilling,
} = require("../../models");

const searchDoctors = async (query) => {
    try {
        const doctors = await User.findAll({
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
                    attributes: ["id", "specialtyName", "specialtyDescription"],
                },
                {
                    model: DoctorAvailability,
                    attributes: [
                    "id",
                    "dayOfWeek",
                    "startTime",
                    "endTime",
                    "isAvailable",
                    ],
                },
            ],
            attributes: {
                exclude: ["password"],
            },
        });

        const doctorIds = doctors.map((doctor) => doctor.id);

        const billings = await DoctorBilling.findAll({
            where: { doctorId: { [Op.in]: doctorIds } },
        });

        const billingMap = {};
        billings.forEach((billing) => {
            billingMap[billing.doctorId] = billing.totalAmount;
        });

        const results = doctors.map((doctor) => {
            const doctorJSON = doctor.toJSON();
            doctorJSON.consultationCost = billingMap[doctor.id] || null;
            return doctorJSON;
        });

        return results;
    } catch (error) {
        throw new Error("Error searching doctors: " + error.message);
    }
};

module.exports = {
    searchDoctors,
};
