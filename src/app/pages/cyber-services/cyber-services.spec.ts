import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CyberServices } from './cyber-services';

describe('CyberServices', () => {
  let component: CyberServices;
  let fixture: ComponentFixture<CyberServices>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CyberServices],
    }).compileComponents();

    fixture = TestBed.createComponent(CyberServices);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
