import { ComponentFixture, TestBed } from '@angular/core/testing';
import { WebFeatureQuests } from './web-feature-quests';

describe('WebFeatureQuests', () => {
  let component: WebFeatureQuests;
  let fixture: ComponentFixture<WebFeatureQuests>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [WebFeatureQuests],
    }).compileComponents();

    fixture = TestBed.createComponent(WebFeatureQuests);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
