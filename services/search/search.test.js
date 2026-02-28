const searchService = require("./index");
const { User, DoctorBilling } = require("../../models");

jest.mock("../../models", () => ({
  User: {
    findAll: jest.fn(),
  },
  Specialty: {},
  DoctorAvailability: {},
  DoctorBilling: {
    findAll: jest.fn(),
  },
}));

describe("Search Service", () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  it("debería retornar doctores que coincidan por firstName", async () => {
    const mockDoctors = [
      {
        id: 2,
        firstName: "Jane",
        lastName: "Smith",
        email: "jane.smith@example.com",
        phoneNumber: "098-765-4321",
        role: "Doctor",
        specialty: "Cardiology",
        specialtyId: 3,
        licenseNumber: "D123456",
        clinicAddress: "123 Heart Lane, Cardio City",
        Specialty: {
          id: 3,
          specialtyName: "Cardiology",
          specialtyDescription: "Especialidad médica dedicada al diagnóstico y tratamiento de enfermedades del corazón y el sistema circulatorio, incluyendo hipertensión, arritmias y fallos cardíacos.",
        },
        DoctorAvailabilities: [
          {
            id: 1,
            dayOfWeek: "Monday",
            startTime: "13:00:00",
            endTime: "17:00:00",
            isAvailable: true,
          },
        ],
        toJSON: function () {
          const { toJSON, ...rest } = this;
          return rest;
        },
      },
    ];

    User.findAll.mockResolvedValue(mockDoctors);
    DoctorBilling.findAll.mockResolvedValue([
      { doctorId: 2, totalAmount: 150.0 },
    ]);

    const result = await searchService.searchDoctors("Jane");

    expect(result).toHaveLength(1);
    expect(result[0].firstName).toBe("Jane");
    expect(result[0].consultationCost).toBe(150.0);
    expect(User.findAll).toHaveBeenCalledTimes(1);
    expect(DoctorBilling.findAll).toHaveBeenCalledTimes(1);
  });

  it("debería retornar doctores que coincidan por lastName", async () => {
    const mockDoctors = [
      {
        id: 10,
        firstName: "Henry",
        lastName: "Anderson",
        email: "henry.anderson@example.com",
        phoneNumber: "567-890-1234",
        role: "Doctor",
        specialty: "Dermatology",
        specialtyId: 2,
        licenseNumber: "D901234",
        clinicAddress: "456 Skin Ave, Derm City",
        Specialty: {
          id: 2,
          specialtyName: "Dermatology",
          specialtyDescription: "Disciplina médica que se dedica al estudio, diagnóstico y tratamiento de enfermedades de la piel, el cabello y las uñas, incluyendo afecciones como acné, psoriasis y cáncer de piel.",
        },
        DoctorAvailabilities: [],
        toJSON: function () {
          const { toJSON, ...rest } = this;
          return rest;
        },
      },
    ];

    User.findAll.mockResolvedValue(mockDoctors);
    DoctorBilling.findAll.mockResolvedValue([
      { doctorId: 10, totalAmount: 200.0 },
    ]);

    const result = await searchService.searchDoctors("Anderson");

    expect(result).toHaveLength(1);
    expect(result[0].lastName).toBe("Anderson");
    expect(result[0].consultationCost).toBe(200.0);
  });

  it("debería retornar doctores que coincidan por specialty", async () => {
    const mockDoctors = [
      {
        id: 4,
        firstName: "Bob",
        lastName: "Brown",
        email: "bob.brown@example.com",
        phoneNumber: "789-012-3456",
        role: "Doctor",
        specialty: "Neurology",
        specialtyId: 5,
        licenseNumber: "D654321",
        clinicAddress: "456 Brain Blvd, Neuro Town",
        Specialty: {
          id: 5,
          specialtyName: "Neurology",
          specialtyDescription: "Rama de la medicina que se centra en el estudio y tratamiento de trastornos del sistema nervioso, incluyendo el cerebro, la médula espinal y los nervios periféricos.",
        },
        DoctorAvailabilities: [
          {
            id: 2,
            dayOfWeek: "Wednesday",
            startTime: "08:00:00",
            endTime: "12:00:00",
            isAvailable: true,
          },
        ],
        toJSON: function () {
          const { toJSON, ...rest } = this;
          return rest;
        },
      },
    ];

    User.findAll.mockResolvedValue(mockDoctors);
    DoctorBilling.findAll.mockResolvedValue([
      { doctorId: 4, totalAmount: 300.0 },
    ]);

    const result = await searchService.searchDoctors("Neurology");

    expect(result).toHaveLength(1);
    expect(result[0].specialty).toBe("Neurology");
    expect(result[0].consultationCost).toBe(300.0);
  });

  it("debería retornar un array vacío cuando no hay coincidencias", async () => {
    User.findAll.mockResolvedValue([]);
    DoctorBilling.findAll.mockResolvedValue([]);

    const result = await searchService.searchDoctors("NonExistent");

    expect(result).toEqual([]);
    expect(result).toHaveLength(0);
  });

  it("debería retornar consultationCost como null cuando el doctor no tiene billing", async () => {
    const mockDoctors = [
      {
        id: 6,
        firstName: "Diana",
        lastName: "Miller",
        email: "diana.miller@example.com",
        phoneNumber: "345-678-9012",
        role: "Doctor",
        specialty: "Pediatrics",
        specialtyId: 4,
        licenseNumber: "D789012",
        clinicAddress: "789 Child St, Pediatric City",
        Specialty: {
          id: 4,
          specialtyName: "Pediatrics",
          specialtyDescription: "Especialidad que se ocupa del cuidado de la salud de los niños, desde el nacimiento hasta la adolescencia, incluyendo prevención, diagnóstico y tratamiento de enfermedades infantiles.",
        },
        DoctorAvailabilities: [],
        toJSON: function () {
          const { toJSON, ...rest } = this;
          return rest;
        },
      },
    ];

    User.findAll.mockResolvedValue(mockDoctors);
    DoctorBilling.findAll.mockResolvedValue([]);

    const result = await searchService.searchDoctors("Diana");

    expect(result).toHaveLength(1);
    expect(result[0].consultationCost).toBeNull();
  });

  it("debería retornar múltiples doctores cuando varios coinciden", async () => {
    const mockDoctors = [
      {
        id: 2,
        firstName: "Jane",
        lastName: "Smith",
        email: "jane.smith@example.com",
        phoneNumber: "098-765-4321",
        role: "Doctor",
        specialty: "Cardiology",
        specialtyId: 3,
        licenseNumber: "D123456",
        clinicAddress: "123 Heart Lane, Cardio City",
        Specialty: { id: 3, specialtyName: "Cardiology", specialtyDescription: "Especialidad médica dedicada al diagnóstico y tratamiento de enfermedades del corazón y el sistema circulatorio, incluyendo hipertensión, arritmias y fallos cardíacos." },
        DoctorAvailabilities: [],
        toJSON: function () {
          const { toJSON, ...rest } = this;
          return rest;
        },
      },
      {
        id: 8,
        firstName: "Frank",
        lastName: "Moore",
        email: "frank.moore@example.com",
        phoneNumber: "901-234-5678",
        role: "Doctor",
        specialty: "Orthopedics",
        specialtyId: 1,
        licenseNumber: "D890123",
        clinicAddress: "123 Bone Rd, Orthopedic City",
        Specialty: { id: 1, specialtyName: "Orthopedics", specialtyDescription: "Campo médico que trata enfermedades y lesiones del sistema musculoesquelético, incluyendo huesos, músculos, articulaciones y ligamentos, con enfoque en cirugía y rehabilitación." },
        DoctorAvailabilities: [],
        toJSON: function () {
          const { toJSON, ...rest } = this;
          return rest;
        },
      },
    ];

    User.findAll.mockResolvedValue(mockDoctors);
    DoctorBilling.findAll.mockResolvedValue([
      { doctorId: 2, totalAmount: 150.0 },
      { doctorId: 8, totalAmount: 250.0 },
    ]);

    const result = await searchService.searchDoctors("Doctor");

    expect(result).toHaveLength(2);
    expect(result[0].consultationCost).toBe(150.0);
    expect(result[1].consultationCost).toBe(250.0);
  });

  it("debería lanzar un error si algo sale mal", async () => {
    User.findAll.mockRejectedValue(new Error("Database error"));

    const promise = searchService.searchDoctors("test");

    await expect(promise).rejects.toThrow("Error searching doctors:");
  });
});
