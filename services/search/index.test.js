const searchService = require("./index");
const { User, Specialty, DoctorBilling, DoctorAvailability } = require("../../models");

// Mock the models
jest.mock("../../models", () => ({
  User: {
    findAll: jest.fn(),
  },
  Specialty: {},
  DoctorBilling: {},
  DoctorAvailability: {},
}));

describe("Search Service", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should return empty array if no doctors match the search query", async () => {
    // Arrange
    User.findAll.mockResolvedValue([]);

    // Act
    const result = await searchService.searchDoctors("nonexistent");

    // Assert
    expect(result).toEqual({ total: 0, results: [] });
    expect(User.findAll).toHaveBeenCalled();
  });

  it("should search doctors by firstName", async () => {
    // Arrange
    const mockDoctors = [
      {
        id: 1,
        firstName: "Juan",
        lastName: "Pérez",
        clinicAddress: "Calle Principal 123",
        phoneNumber: "555-1234",
        toJSON: function() {
          return {
            id: this.id,
            firstName: this.firstName,
            lastName: this.lastName,
            clinicAddress: this.clinicAddress,
            phoneNumber: this.phoneNumber,
            Specialty: null,
            DoctorBillings: [],
            DoctorAvailabilities: [],
          };
        },
      },
    ];

    User.findAll.mockResolvedValue(mockDoctors);

    // Act
    const result = await searchService.searchDoctors("Juan");

    // Assert
    expect(result.total).toBe(1);
    expect(result.results[0]).toMatchObject({
      id: 1,
      firstName: "Juan",
      lastName: "Pérez",
      address: "Calle Principal 123",
      phoneNumber: "555-1234",
    });
  });

  it("should search doctors by lastName", async () => {
    // Arrange
    const mockDoctors = [
      {
        id: 1,
        firstName: "Juan",
        lastName: "Pérez",
        clinicAddress: "Calle Principal 123",
        phoneNumber: "555-1234",
        toJSON: function() {
          return {
            id: this.id,
            firstName: this.firstName,
            lastName: this.lastName,
            clinicAddress: this.clinicAddress,
            phoneNumber: this.phoneNumber,
            Specialty: null,
            DoctorBillings: [],
            DoctorAvailabilities: [],
          };
        },
      },
    ];

    User.findAll.mockResolvedValue(mockDoctors);

    // Act
    const result = await searchService.searchDoctors("Pérez");

    // Assert
    expect(result.total).toBe(1);
    expect(result.results[0].lastName).toBe("Pérez");
  });

  it("should search doctors by specialty name", async () => {
    // Arrange
    const mockDoctors = [
      {
        id: 1,
        firstName: "Juan",
        lastName: "Pérez",
        clinicAddress: "Calle Principal 123",
        phoneNumber: "555-1234",
        toJSON: function() {
          return {
            id: this.id,
            firstName: this.firstName,
            lastName: this.lastName,
            clinicAddress: this.clinicAddress,
            phoneNumber: this.phoneNumber,
            Specialty: {
              id: 1,
              specialtyName: "Cardiología",
              specialtyDescription: "Especialidad del corazón",
            },
            DoctorBillings: [],
            DoctorAvailabilities: [],
          };
        },
      },
    ];

    User.findAll.mockResolvedValueOnce([]).mockResolvedValueOnce(mockDoctors);

    // Act
    const result = await searchService.searchDoctors("Cardiología");

    // Assert
    expect(result.total).toBe(1);
    expect(result.results[0].specialty).toBe("Cardiología");
  });

  it("should include doctor billing information", async () => {
    // Arrange
    const mockDoctors = [
      {
        id: 1,
        firstName: "Juan",
        lastName: "Pérez",
        clinicAddress: "Calle Principal 123",
        phoneNumber: "555-1234",
        toJSON: function() {
          return {
            id: this.id,
            firstName: this.firstName,
            lastName: this.lastName,
            clinicAddress: this.clinicAddress,
            phoneNumber: this.phoneNumber,
            Specialty: null,
            DoctorBillings: [
              { id: 1, totalAmount: 500 },
            ],
            DoctorAvailabilities: [],
          };
        },
      },
    ];

    User.findAll.mockResolvedValue(mockDoctors);

    // Act
    const result = await searchService.searchDoctors("Juan");

    // Assert
    expect(result.results[0].billing).toEqual({
      cost: 500,
      currency: "MXN",
    });
  });

  it("should include doctor availability information", async () => {
    // Arrange
    const mockDoctors = [
      {
        id: 1,
        firstName: "Juan",
        lastName: "Pérez",
        clinicAddress: "Calle Principal 123",
        phoneNumber: "555-1234",
        toJSON: function() {
          return {
            id: this.id,
            firstName: this.firstName,
            lastName: this.lastName,
            clinicAddress: this.clinicAddress,
            phoneNumber: this.phoneNumber,
            Specialty: null,
            DoctorBillings: [],
            DoctorAvailabilities: [
              { id: 1, dayOfWeek: "Monday", startTime: "09:00:00", endTime: "17:00:00" },
              { id: 2, dayOfWeek: "Wednesday", startTime: "09:00:00", endTime: "17:00:00" },
            ],
          };
        },
      },
    ];

    User.findAll.mockResolvedValue(mockDoctors);

    // Act
    const result = await searchService.searchDoctors("Juan");

    // Assert
    expect(result.results[0].availabilities).toHaveLength(2);
    expect(result.results[0].availabilities[0]).toEqual({
      day: "Monday",
      startTime: "09:00:00",
      endTime: "17:00:00",
    });
  });

  it("should throw an error if database operation fails", async () => {
    // Arrange
    User.findAll.mockRejectedValue(new Error("Database connection failed"));

    // Act & Assert
    await expect(searchService.searchDoctors("test")).rejects.toThrow(
      "Error searching doctors: Database connection failed"
    );
  });

  it("should handle empty query gracefully", async () => {
    // Arrange
    User.findAll.mockResolvedValue([]);

    // Act
    const result = await searchService.searchDoctors("   ");

    // Assert
    expect(result.total).toBe(0);
  });
});
