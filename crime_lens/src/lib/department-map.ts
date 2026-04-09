const SPECIFIC_TYPE_MAP: Record<string, string> = {
    "report crime": "Police",
    "fire outbreak": "Fire Department",
    "medical emergency": "Medical/Health Department",
    "natural disaster": "Disaster Management",
    "violence": "Women & Child Safety Cell",
    "locality issue": "Municipal Corporation",
    "other": "Other",
};

const KEYWORD_RULES: Array<{ keyword: string; department: string }> = [
    { keyword: "pothole", department: "Roads & Public Works (PWD)" },
    { keyword: "road damage", department: "Roads & Public Works (PWD)" },
    { keyword: "broken road", department: "Roads & Public Works (PWD)" },
    { keyword: "cracked road", department: "Roads & Public Works (PWD)" },
    { keyword: "damaged road", department: "Roads & Public Works (PWD)" },
    { keyword: "asphalt", department: "Roads & Public Works (PWD)" },
    { keyword: "pavement", department: "Roads & Public Works (PWD)" },
    { keyword: "sunken", department: "Roads & Public Works (PWD)" },
    { keyword: "uneven", department: "Roads & Public Works (PWD)" },
    { keyword: "eroded", department: "Roads & Public Works (PWD)" },
    { keyword: "traffic", department: "Traffic Police" },
    { keyword: "road", department: "Roads & Public Works (PWD)" },
    { keyword: "electric", department: "Electricity Department" },
    { keyword: "power", department: "Electricity Department" },
    { keyword: "water", department: "Water Supply & Sewage" },
    { keyword: "sewage", department: "Water Supply & Sewage" },
    { keyword: "animal", department: "Animal Control" },
    { keyword: "cyber", department: "Cyber Crime Cell" },
];

const DEFAULT_DEPARTMENT = "Other";

export function inferDepartmentName(input?: string | null): string {
    if (!input) return DEFAULT_DEPARTMENT;
    const normalized = input.trim().toLowerCase();

    // FIRST: Check for road damage keywords (highest priority)
    const roadDamageKeywords = ['pothole', 'road damage', 'broken road', 'cracked road', 'damaged road', 'asphalt', 'pavement', 'sunken', 'uneven', 'eroded'];
    if (roadDamageKeywords.some(keyword => normalized.includes(keyword))) {
        return "Roads & Public Works (PWD)";
    }

    // SECOND: Check specific type mapping
    if (normalized in SPECIFIC_TYPE_MAP) {
        return SPECIFIC_TYPE_MAP[normalized];
    }

    // THIRD: Check other keyword rules
    const ruleMatch = KEYWORD_RULES.find((rule) => normalized.includes(rule.keyword));
    if (ruleMatch) {
        return ruleMatch.department;
    }

    return DEFAULT_DEPARTMENT;
}
