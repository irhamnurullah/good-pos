import { Test, TestingModule } from '@nestjs/testing';
import { ReportController } from './report.controller';
import { ReportService } from './report.service';

describe('ReportController', () => {
  let controller: ReportController;
  const mockService = { report: jest.fn(), dashboard: jest.fn() };
  const user = { id: 1, tenant_id: 6, role: 'Pemilik' };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ReportController],
      providers: [{ provide: ReportService, useValue: mockService }],
    }).compile();
    controller = module.get(ReportController);
  });

  it('report & dashboard memakai tenant user', async () => {
    await controller.report(user, { from: '2026-11-01' });
    await controller.dashboard(user);
    expect(mockService.report).toHaveBeenCalledWith(6, { from: '2026-11-01' });
    expect(mockService.dashboard).toHaveBeenCalledWith(6);
  });
});
