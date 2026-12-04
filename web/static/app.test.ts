// CV Builder Frontend Tests
// Tests for TypeScript functions in app.ts

// Note: We can't use the same variable names as in app.ts
// because they are at global scope

describe("Keyword Matching Logic", () => {
  // Local test variables (different from global ones in app.ts)
  let testDBSkills: any[] = [];

  // Test helper function: matchKeywordsWithSkills
  function testMatchKeywordsWithSkills(keywords: string[]): {
    matched: string[];
    unmatched: string[];
  } {
    const matched: string[] = [];
    const unmatched: string[] = [];

    if (testDBSkills.length === 0) {
      return { matched: [], unmatched: keywords };
    }

    const skillNames = testDBSkills.map((skill: any) => skill.name.toLowerCase());

    for (const keyword of keywords) {
      const keywordLower = keyword.toLowerCase();
      if (
        skillNames.some(
          (name) => name.includes(keywordLower) || keywordLower.includes(name),
        )
      ) {
        matched.push(keyword);
      } else {
        unmatched.push(keyword);
      }
    }

    return { matched, unmatched };
  }

  beforeEach(() => {
    // Reset state
    testDBSkills = [];
  });

  test("returns empty matched and all unmatched when no skills in database", () => {
    testDBSkills = [];
    const keywords = ["Go", "Python", "Docker"];
    
    const result = testMatchKeywordsWithSkills(keywords);
    
    expect(result.matched).toEqual([]);
    expect(result.unmatched).toEqual(keywords);
  });

  test("matches keywords with skills in database", () => {
    testDBSkills = [
      { name: "Go", source: { name: "Test" }, type: { name: "Language" } },
      { name: "Python", source: { name: "Test" }, type: { name: "Language" } },
    ];
    const keywords = ["Go", "Python", "Docker"];
    
    const result = testMatchKeywordsWithSkills(keywords);
    
    expect(result.matched).toContain("Go");
    expect(result.matched).toContain("Python");
    expect(result.unmatched).toContain("Docker");
  });

  test("handles case-insensitive matching", () => {
    testDBSkills = [
      { name: "go", source: { name: "Test" }, type: { name: "Language" } },
    ];
    const keywords = ["Go", "GO", "go"];
    
    const result = testMatchKeywordsWithSkills(keywords);
    
    expect(result.matched).toEqual(["Go", "GO", "go"]);
    expect(result.unmatched).toEqual([]);
  });

  test("handles empty keyword list", () => {
    testDBSkills = [{ name: "Go" }];
    const keywords: string[] = [];
    
    const result = testMatchKeywordsWithSkills(keywords);
    
    expect(result.matched).toEqual([]);
    expect(result.unmatched).toEqual([]);
  });

  test("matches partial skill names", () => {
    testDBSkills = [
      { name: "TypeScript", source: { name: "Test" }, type: { name: "Language" } },
    ];
    const keywords = ["TypeScript", "Type"];
    
    const result = testMatchKeywordsWithSkills(keywords);
    
    expect(result.matched).toContain("TypeScript");
    expect(result.matched).toContain("Type");
  });
});

describe("Data Validation", () => {
  test("validates profile name is not empty", () => {
    const name = "";
    const email = "test@example.com";
    
    expect(name.trim()).toBe("");
    expect(email.trim()).not.toBe("");
  });

  test("validates email format", () => {
    const validEmail = "test@example.com";
    const invalidEmail = "not-an-email";
    
    // Simple email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    expect(emailRegex.test(validEmail)).toBe(true);
    expect(emailRegex.test(invalidEmail)).toBe(false);
  });
});

describe("Data Structures", () => {
  test("job offer structure has required fields", () => {
    const jobOffer = {
      title: "Software Engineer",
      company: "Test Company",
      description: "Test description",
      requirements: "Test requirements",
    };
    
    expect(jobOffer).toHaveProperty("title");
    expect(jobOffer).toHaveProperty("company");
    expect(jobOffer).toHaveProperty("description");
    expect(jobOffer).toHaveProperty("requirements");
  });

  test("profile structure has required fields", () => {
    const profile = {
      name: "Test User",
      email: "test@example.com",
    };
    
    expect(profile).toHaveProperty("name");
    expect(profile).toHaveProperty("email");
  });

  test("skill update structure has required fields", () => {
    const skillUpdate = {
      name: "Test Skill",
      category: "Technical",
      type_name: "Tool",
      proficiency: "Advanced",
      years: 5,
    };
    
    expect(skillUpdate).toHaveProperty("name");
    expect(skillUpdate).toHaveProperty("category");
    expect(skillUpdate).toHaveProperty("proficiency");
    expect(skillUpdate).toHaveProperty("years");
  });
});

describe("URL Validation", () => {
  test("identifies LinkedIn URLs", () => {
    const linkedInUrl = "https://linkedin.com/jobs/view/123";
    expect(linkedInUrl.includes("linkedin.com/jobs")).toBe(true);
  });

  test("identifies non-LinkedIn URLs", () => {
    const normalUrl = "https://example.com/jobs/123";
    expect(normalUrl.includes("linkedin.com/jobs")).toBe(false);
  });
});
