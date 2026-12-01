const WEIGHTS = {
    attendance: 0.1,
    midterm: 0.3,
    final: 0.6
};

export const TOTAL_SCHOLARSHIP_FUND = 100_000_000;

const viCollator = new Intl.Collator("vi", { sensitivity: "variant" });

export function calculateSubjectAverage(scores) {
    const [attendance, midterm, final] = scores;

    return (
        attendance * WEIGHTS.attendance +
        midterm * WEIGHTS.midterm +
        final * WEIGHTS.final
    );
}

export function calculateStudentResult(grade, subjects) {
    const subjectResults = subjects.map(subject => {
        const scores = grade.scores[subject.id];

        return {
            subjectId: subject.id,
            subjectName: subject.name,
            scores,
            average: calculateSubjectAverage(scores)
        };
    });

    const average =
        subjectResults.reduce((sum, item) => sum + Math.round(item.average), 0) /
        subjectResults.length;

    const hasFailedSubject = subjectResults.some(
        item => item.average < 5
    );

    let classification;

    if (average >= 8.5) {
        classification = "Giỏi";
    } else if (average >= 7) {
        classification = "Khá";
    } else if (average >= 5) {
        classification = "Trung bình";
    } else {
        classification = "Yếu";
    }

    return {
        subjectResults,
        average,
        classification,
        hasFailedSubject
    };
}

function splitVietnameseName(fullName) {
    const parts = (fullName || "").trim().split(/\s+/).filter(Boolean);

    if (parts.length === 0) {
        return { firstName: "", restName: "" };
    }

    return {
        firstName: parts[parts.length - 1],
        restName: parts.slice(0, -1).join(" ")
    };
}

export function sortStudentsByVietnameseName(students) {
    return [...students].sort((a, b) => {
        const nameA = splitVietnameseName(a.name);
        const nameB = splitVietnameseName(b.name);

        const firstCompare = viCollator.compare(nameA.firstName, nameB.firstName);
        if (firstCompare !== 0) {
            return firstCompare;
        }

        const restCompare = viCollator.compare(nameA.restName, nameB.restName);
        if (restCompare !== 0) {
            return restCompare;
        }

        return String(a.id || "").localeCompare(String(b.id || ""), "vi", { numeric: true });
    });
}

function getStudentId(student) {
    return String(student.id ?? student.student_id ?? student.studentId ?? "");
}

function getStudentAverage(student) {
    const raw = student.average ?? student.gpa ?? student.result?.average ?? 0;
    return Number.isFinite(raw) ? raw : 0;
}

export function calculateScholarships(students) {
    if (!Array.isArray(students) || students.length === 0) {
        return [];
    }

    const sorted = [...students].sort((a, b) => {
        const avgDiff = getStudentAverage(b) - getStudentAverage(a);
        if (Math.abs(avgDiff) > 1e-9) {
            return avgDiff;
        }

        return getStudentId(a).localeCompare(getStudentId(b), "vi", { numeric: true });
    });

    const n = sorted.length;
    const top10End = Math.min(n, Math.ceil(n * 0.1));
    const top30End = Math.min(n, Math.ceil(n * 0.3));
    const top50End = Math.min(n, Math.ceil(n * 0.5));

    const groups = [
        { start: 0, end: top10End, label: "Top 10%", pool: TOTAL_SCHOLARSHIP_FUND * 0.4 },
        { start: top10End, end: top30End, label: "Top 11% - 30%", pool: TOTAL_SCHOLARSHIP_FUND * 0.4 },
        { start: top30End, end: top50End, label: "Top 31% - 50%", pool: TOTAL_SCHOLARSHIP_FUND * 0.2 }
    ];

    let unusedPool = 0;
    for (const group of groups) {
        if (group.end <= group.start) {
            unusedPool += group.pool;
            group.pool = 0;
        }
    }
    if (unusedPool > 0) {
        const firstActiveGroup = groups.find(group => group.end > group.start);
        if (firstActiveGroup) {
            firstActiveGroup.pool += unusedPool;
        }
    }

    const allocated = sorted.map((student, index) => ({
        ...student,
        rank: index + 1,
        scholarshipGroup: "Không đạt",
        scholarship: 0
    }));

    for (const group of groups) {
        const count = group.end - group.start;
        if (count <= 0) continue;

        const baseAmount = Math.floor(group.pool / count / 1000) * 1000;
        const remainder = group.pool - baseAmount * count;
        const extraUnits = Math.floor(remainder / 1000);

        for (let offset = 0; offset < count; offset++) {
            const idx = group.start + offset;
            allocated[idx].scholarshipGroup = group.label;
            allocated[idx].scholarship = baseAmount + (offset < extraUnits ? 1000 : 0);
        }
    }

    return allocated;
}

export function buildStudentRecords(students, subjects, grades) {
    const gradeMap = new Map(grades.map(grade => [grade.student_id, grade]));

    const withResults = students.map(student => {
        const grade = gradeMap.get(student.id) || null;
        const result = grade ? calculateStudentResult(grade, subjects) : null;

        return {
            id: student.id,
            student,
            grade,
            result,
            average: result ? result.average : -1
        };
    });

    const scholarshipInput = withResults.filter(item => item.result !== null);
    const allocated = calculateScholarships(scholarshipInput);
    const allocationMap = new Map(allocated.map(item => [item.id, item]));

    return withResults.map(item => {
        const alloc = allocationMap.get(item.id);

        return {
            ...item.student,
            grade: item.grade,
            result: item.result,
            rank: alloc ? alloc.rank : null,
            scholarshipGroup: alloc ? alloc.scholarshipGroup : "Chưa có điểm",
            scholarship: alloc ? alloc.scholarship : 0
        };
    });
}

export function formatCurrency(amount) {
    return new Intl.NumberFormat("vi-VN", {
        style: "currency",
        currency: "VND",
        maximumFractionDigits: 0
    }).format(amount);
}
