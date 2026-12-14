import maintenanceGuard from "./maintenanceGuard.js";
import { maintenanceService } from "../api/service/maintenanceService.js";

jest.mock("../api/service/maintenanceService.js", () => ({
  maintenanceService: { get: jest.fn() },
}));

const response = () => {
  const res = {};
  res.status = jest.fn(() => res);
  res.json = jest.fn(() => res);
  return res;
};

const request = ({ method = "POST", accept = "*/*", ...rest } = {}) => ({
  method,
  get: (header) => (header.toLowerCase() === "accept" ? accept : undefined),
  ...rest,
});

const run = async (req) => {
  const res = response();
  const next = jest.fn();
  await maintenanceGuard(req, res, next);
  return { res, next };
};

describe("maintenanceGuard middleware", () => {
  beforeEach(() => jest.clearAllMocks());

  it("lets every request through while the app is online", async () => {
    maintenanceService.get.mockResolvedValue({ enabled: false });
    const { next, res } = await run(request({ isAuth: true, userId: 2 }));
    expect(next).toHaveBeenCalled();
    expect(res.status).not.toHaveBeenCalled();
  });

  describe("while offline for maintenance", () => {
    beforeEach(() =>
      maintenanceService.get.mockResolvedValue({ enabled: true }),
    );

    it.each([
      ["a visitor", { isAuth: false }],
      ["a user", { isAuth: true, userId: 2 }],
    ])("answers a 503 to %s", async (_, auth) => {
      const { next, res } = await run(request(auth));
      expect(next).not.toHaveBeenCalled();
      expect(res.status).toHaveBeenCalledWith(503);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({ maintenance: true }),
      );
    });

    it("lets the admin through", async () => {
      const { next } = await run(request({ isAuth: true, userId: 1 }));
      expect(next).toHaveBeenCalled();
      expect(maintenanceService.get).not.toHaveBeenCalled();
    });

    it("lets the pages loaded by the browser through (the app shows the maintenance page)", async () => {
      const { next } = await run(
        request({ method: "GET", accept: "text/html,*/*", isAuth: false }),
      );
      expect(next).toHaveBeenCalled();
    });
  });
});
