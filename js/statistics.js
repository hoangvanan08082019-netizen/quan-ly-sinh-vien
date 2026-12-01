import { formatCurrency } from "./grade-calculator.js";

const CLASSIFICATIONS = ["Giỏi", "Khá", "Trung bình", "Yếu"];

export function computeStatistics(records, subjects) {
    const graded = records.filter(record => record.result !== null);

    let maxAverage = null;
    let topStudents = [];

    if (graded.length > 0) {
        maxAverage = Math.max(...graded.map(r => r.result.average));
        topStudents = graded.filter(
            r => Math.abs(r.result.average - maxAverage) < 1e-9
        );
    }

    const classificationCounts = Object.fromEntries(
        CLASSIFICATIONS.map(level => [level, 0])
    );

    for (const record of graded) {
        const level = record.result.classification;
        if (Object.hasOwn(classificationCounts, level)) {
            classificationCounts[level] += 1;
        }
    }

    const studentsWithLowSubject = graded
        .map(record => {
            const lowSubjects = record.result.subjectResults.filter(
                sub => sub.average < 5
            );
            return lowSubjects.length > 0
                ? { record, lowSubjects }
                : null;
        })
        .filter(Boolean);

    const subjectStats = subjects.map(subject => {
        const entries = graded
            .map(record => {
                const sub = record.result.subjectResults.find(
                    item => item.subjectId === subject.id
                );
                return sub ? { record, average: sub.average } : null;
            })
            .filter(Boolean);

        if (entries.length === 0) {
            return {
                subjectId: subject.id,
                subjectName: subject.name,
                average: 0,
                minScore: 0,
                maxScore: 0,
                minStudents: [],
                maxStudents: []
            };
        }

        const total = entries.reduce((sum, e) => sum + e.average, 0);
        const minScore = Math.min(...entries.map(e => e.average));
        const maxScore = Math.max(...entries.map(e => e.average));

        const minStudents = entries
            .filter(e => Math.abs(e.average - minScore) < 1e-9)
            .map(e => `${e.record.name} (${e.record.id})`);

        const maxStudents = entries
            .filter(e => Math.abs(e.average - maxScore) < 1e-9)
            .map(e => `${e.record.name} (${e.record.id})`);

        return {
            subjectId: subject.id,
            subjectName: subject.name,
            average: total / entries.length,
            minScore,
            maxScore,
            minStudents,
            maxStudents
        };
    });

    return {
        totalGraded: graded.length,
        maxAverage,
        topStudents,
        classificationCounts,
        studentsWithLowSubject,
        subjectStats
    };
}

export function renderStatistics(records, subjects) {
    const container = document.getElementById("statisticsContent");
    if (!container) return;

    const stats = computeStatistics(records, subjects);

    const topStudentHtml = stats.topStudents.length
        ? stats.topStudents.map(student => `
            <div class="top-student-card">
                <div class="top-student-main">
                    <span class="top-badge">Hạng #${student.rank} · Điểm TB cao nhất</span>
                    <h3>${student.name}</h3>
                    <p>${student.id} · Lớp ${student.class}</p>
                </div>
                <div class="top-student-metrics">
                    <div>
                        <span>Điểm TB học kỳ</span>
                        <strong>${student.result.average.toFixed(2)}</strong>
                    </div>
                    <div>
                        <span>Xếp loại</span>
                        <strong>${student.result.classification}</strong>
                    </div>
                    <div>
                        <span>Học bổng (${student.scholarshipGroup})</span>
                        <strong>${formatCurrency(student.scholarship)}</strong>
                    </div>
                </div>
            </div>
        `).join("")
        : `<p class="empty-note">Chưa có dữ liệu điểm sinh viên.</p>`;

    const classificationHtml = CLASSIFICATIONS.map(level => {
        const count = stats.classificationCounts[level] || 0;
        const percent = stats.totalGraded
            ? ((count / stats.totalGraded) * 100).toFixed(1)
            : "0.0";

        return `
            <div class="stat-box">
                <span class="stat-label">${level}</span>
                <strong class="stat-value">${count}</strong>
                <span class="stat-sub">${percent}% tổng lớp</span>
            </div>
        `;
    }).join("");

    const lowSubjectHtml = stats.studentsWithLowSubject.length
        ? `
            <div class="table-wrapper">
                <table class="stats-table">
                    <thead>
                        <tr>
                            <th>Mã SV</th>
                            <th>Họ và tên</th>
                            <th>Lớp</th>
                            <th>Điểm TB học kỳ</th>
                            <th>Xếp loại</th>
                            <th>Các môn dưới 5.00</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${stats.studentsWithLowSubject.map(({ record, lowSubjects }) => `
                            <tr>
                                <td>${record.id}</td>
                                <td class="student-name">${record.name}</td>
                                <td>${record.class}</td>
                                <td class="average-score">${record.result.average.toFixed(2)}</td>
                                <td><span class="classification">${record.result.classification}</span></td>
                                <td class="text-left">
                                    ${lowSubjects.map(sub => `
                                        <span class="low-score-badge">
                                            ${sub.subjectName}: <strong>${sub.average.toFixed(2)}</strong>
                                        </span>
                                    `).join(" ")}
                                </td>
                            </tr>
                        `).join("")}
                    </tbody>
                </table>
            </div>
        `
        : `<p class="empty-note">Không có sinh viên nào có môn dưới 5.00.</p>`;

    const subjectStatsHtml = `
        <div class="table-wrapper">
            <table class="stats-table">
                <thead>
                    <tr>
                        <th>Mã môn</th>
                        <th>Tên môn học</th>
                        <th>Điểm trung bình</th>
                        <th>Điểm thấp nhất</th>
                        <th>Điểm cao nhất</th>
                    </tr>
                </thead>
                <tbody>
                    ${stats.subjectStats.map(sub => `
                        <tr>
                            <td>${sub.subjectId}</td>
                            <td class="student-name">${sub.subjectName}</td>
                            <td class="average-score">${sub.average.toFixed(2)}</td>
                            <td>
                                <span class="score-min">${sub.minScore.toFixed(2)}</span>
                                <small class="score-holders">${sub.minStudents.join(", ")}</small>
                            </td>
                            <td>
                                <span class="score-max">${sub.maxScore.toFixed(2)}</span>
                                <small class="score-holders">${sub.maxStudents.join(", ")}</small>
                            </td>
                        </tr>
                    `).join("")}
                </tbody>
            </table>
        </div>
    `;

    container.innerHTML = `
        <section class="panel stats-section">
            <div class="panel-heading">
                <div>
                    <h2>Sinh viên có điểm trung bình học kỳ cao nhất</h2>
                    <p>Ghi nhận sinh viên dẫn đầu thành tích học tập trong kỳ.</p>
                </div>
            </div>
            ${topStudentHtml}
        </section>

        <section class="panel stats-section">
            <div class="panel-heading">
                <div>
                    <h2>Thống kê theo mức xếp loại</h2>
                    <p>Phân bố ${stats.totalGraded} sinh viên theo các mức học lực.</p>
                </div>
            </div>
            <div class="stat-grid">
                ${classificationHtml}
            </div>
        </section>

        <section class="panel stats-section">
            <div class="panel-heading">
                <div>
                    <h2>Sinh viên có ít nhất một môn dưới 5</h2>
                    <p>Tổng cộng ${stats.studentsWithLowSubject.length} sinh viên cần chú ý cải thiện kết quả.</p>
                </div>
            </div>
            ${lowSubjectHtml}
        </section>

        <section class="panel stats-section">
            <div class="panel-heading">
                <div>
                    <h2>Thống kê điểm của lớp theo từng môn học</h2>
                    <p>Điểm trung bình, điểm thấp nhất và điểm cao nhất của từng môn.</p>
                </div>
            </div>
            ${subjectStatsHtml}
        </section>
    `;
}
