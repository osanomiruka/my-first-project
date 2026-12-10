import { ComponentFixture, TestBed } from '@angular/core/testing';
import { PoultryShop } from './poultry-shop';

describe('PoultryShop', () => {
  let component: PoultryShop;
  let fixture: ComponentFixture<PoultryShop>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PoultryShop],
    }).compileComponents();

    fixture = TestBed.createComponent(PoultryShop);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
