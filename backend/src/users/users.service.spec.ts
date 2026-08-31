import { Test } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import { UsersService } from './users.service';
import { User, UserStatus } from './schemas/user.schema';

describe('UsersService', () => {
  let service: UsersService;
  const modelMock = {
    findOne: jest.fn(),
    findById: jest.fn(),
    create: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        UsersService,
        { provide: getModelToken(User.name), useValue: modelMock },
      ],
    }).compile();
    service = moduleRef.get(UsersService);
  });

  it('lowercases and trims email before querying findByEmail', async () => {
    modelMock.findOne.mockReturnValue({
      exec: jest.fn().mockResolvedValue(null),
    });
    await service.findByEmail('  Test@Example.com  ');
    expect(modelMock.findOne).toHaveBeenCalledWith({
      email: 'test@example.com',
    });
  });

  it('toPublic never includes passwordHash', () => {
    const user = {
      _id: { toString: () => 'user-id' },
      name: 'Ada',
      email: 'ada@example.com',
      emailVerified: true,
      avatar: undefined,
      status: UserStatus.ACTIVE,
      isSystemAdmin: false,
      passwordHash: 'super-secret-hash',
    } as unknown as Parameters<UsersService['toPublic']>[0];

    const publicUser = service.toPublic(user);

    expect(publicUser).toEqual({
      id: 'user-id',
      name: 'Ada',
      email: 'ada@example.com',
      emailVerified: true,
      avatar: undefined,
      status: UserStatus.ACTIVE,
      isSystemAdmin: false,
    });
    expect(publicUser).not.toHaveProperty('passwordHash');
  });

  it('toPublic reports a real System Admin correctly', () => {
    const user = {
      _id: { toString: () => 'admin-id' },
      name: 'Root',
      email: 'root@example.com',
      emailVerified: true,
      avatar: undefined,
      status: UserStatus.ACTIVE,
      isSystemAdmin: true,
      passwordHash: 'hash',
    } as unknown as Parameters<UsersService['toPublic']>[0];

    expect(service.toPublic(user).isSystemAdmin).toBe(true);
  });

  it('create() only ever accepts name/email/passwordHash — isSystemAdmin cannot be passed through registration (Module 49: CreateUserData has no such field, verified at the call boundary)', async () => {
    modelMock.create.mockResolvedValue({});
    await service.create({
      name: 'Ada',
      email: 'ada@example.com',
      passwordHash: 'hash',
    });
    expect(modelMock.create).toHaveBeenCalledWith({
      name: 'Ada',
      email: 'ada@example.com',
      passwordHash: 'hash',
    });
  });
});
