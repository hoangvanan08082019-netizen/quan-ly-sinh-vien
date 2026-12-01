import { formatCurrency, TOTAL_SCHOLARSHIP_FUND } from "./grade-calculator.js";

function formatScore(score) {
    return score.toFixed(2);
}

function getScholarshipBadgeClass(group) {
    if (group === "Top 10%") return "scholarship-badge tier-1";
    if (group === "Top 11% - 30%") return "scholarship-badge tier-2";
    if (group === "Top 31% - 50%") return "scholarship-badge tier-3";
    return "scholarship-badge tier-none";
}

export function renderStudentList(displayRecords, allRecords, subjects) {
    const tableHead = document.getElementById("tableHead");
    const tableBody = document.getElementById("studentTableBody");

    tableHead.innerHTML = `
        <tr>
            <th>Hạng</th>
            <th>Mã SV</th>
            <th>Họ và tên</th>
            ${subjects.map(subject => `<th>${subject.name}</th>`).join("")}
            <th>Điểm TB</th>
            <th>Xếp loại</th>
            <th>Nhóm học bổng</th>
            <th>Học bổng</th>
            <th>Chi tiết</th>
        </tr>
    `;

    if (displayRecords.length === 0) {
        tableBody.innerHTML = `
            <tr>
                <td colspan="${subjects.length + 8}" class="empty-row">
                    Không tìm thấy sinh viên phù hợp.
                </td>
            </tr>
        `;
    } else {
        tableBody.innerHTML = displayRecords.map(record => {
            if (!record.result) {
                return `
                    <tr>
                        <td>—</td>
                        <td>${record.id}</td>
                        <td class="student-name">${record.name}</td>
                        <td colspan="${subjects.length + 6}">
                            Chưa có dữ liệu điểm
                        </td>
                    </tr>
                `;
            }

            const result = record.result;

            return `
                <tr>
                    <td><span class="rank-pill">#${record.rank}</span></td>
                    <td>${record.id}</td>
                    <td class="student-name">${record.name}</td>
                    ${result.subjectResults.map(item => `
                        <td class="${item.average < 5 ? "score-fail" : ""}">
                            ${formatScore(item.average)}
                        </td>
                    `).join("")}
                    <td class="average-score">
                        ${formatScore(result.average)}
                    </td>
                    <td>
                        <span class="classification">
                            ${result.classification}
                        </span>
                    </td>
                    <td>
                        <span class="${getScholarshipBadgeClass(record.scholarshipGroup)}">
                            ${record.scholarshipGroup}
                        </span>
                    </td>
                    <td class="scholarship-amount">
                        ${formatCurrency(record.scholarship)}
                    </td>
                    <td>
                        <button class="detail-button" data-student-id="${record.id}">
                            Xem / Sửa
                        </button>
                    </td>
                </tr>
            `;
        }).join("");
    }

    const gradedRecords = allRecords.filter(record => record.result !== null);

    document.getElementById("totalStudents").textContent = allRecords.length;

    const classAverage = gradedRecords.length
        ? gradedRecords.reduce((sum, item) => sum + item.result.average, 0) /
          gradedRecords.length
        : 0;

    document.getElementById("classAverage").textContent = classAverage.toFixed(2);

    document.getElementById("scholarshipCount").textContent =
        gradedRecords.filter(item => item.scholarship > 0).length;

    const totalFundEl = document.getElementById("totalScholarshipFund");
    if (totalFundEl) {
        const allocatedSum = gradedRecords.reduce((sum, item) => sum + item.scholarship, 0);
        totalFundEl.textContent = formatCurrency(allocatedSum || TOTAL_SCHOLARSHIP_FUND);
    }

    document.getElementById("resultCount").textContent =
        `Hiển thị ${displayRecords.length} / ${allRecords.length} sinh viên`;
}
