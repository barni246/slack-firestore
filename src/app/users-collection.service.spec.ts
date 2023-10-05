import { TestBed } from '@angular/core/testing';

import { UsersCollectionService } from './users-collection.service';

describe('UsersCollectionService', () => {
  let service: UsersCollectionService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(UsersCollectionService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
