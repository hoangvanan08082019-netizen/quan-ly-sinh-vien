import { formatCurrency } from "./grade-calculator.js";

function formatDiff(diff) {
    if (Math.abs(diff) < 1e-9) {
        return `<span class="diff-equal">0.00</span>`;
    }

    const sign = diff > 0 ? "+" : "";
    const cls = diff > 0 ? "diff-positive" : "diff-negative";
    return `<span class="${cls}">${sign}${diff.toFixed(2)}</span>`;
}

export function setupComparisonView(getRecords, subjects) {
    const selectA = document.getElementById("compareStudentA");
    const selectB = document.getElementById("compareStudentB");
    const swapBtn = document.getElementById("swapCompareBtn");
    const resultContainer = document.getElementById("compareResult");

    function populateSelects() {
        const records = getRecords();
        const prevA = selectA.value;
        const prevB = selectB.value;

        const optionsHtml = records.map(record =>
            `<option value="${record.id}">${record.id} - ${record.name}</option>`
        ).join("");

        selectA.innerHTML = optionsHtml;
        selectB.innerHTML = optionsHtml;

        if (records.some(r => r.id === prevA)) {
            selectA.value = prevA;
        } else if (records.length > 0) {
            selectA.value = records[0].id;
        }

        if (records.some(r => r.id === prevB)) {
            selectB.value = prevB;
        } else if (records.length > 1) {
            selectB.value = records[1].id;
        } else if (records.length > 0) {
            selectB.value = records[0].id;
        }
    }

    function renderComparison() {
        const records = getRecords();
        const studentA = records.find(r => r.id === selectA.value);
        const studentB = records.find(r => r.id === selectB.value);

        if (!studentA || !studentB || !studentA.result || !studentB.result) {
            resultContainer.innerHTML = `<p class="empty-note">Không có đủ dữ liệu điểm để so sánh.</p>`;
            return;
        }

        const sameStudentNotice = studentA.id === studentB.id
            ? `<p class="compare-notice">Bạn đang chọn cùng một sinh viên. Hãy chọn hai sinh viên khác nhau để đối chiếu.</p>`
            : "";

        const rowsHtml = subjects.map(subject => {
            const subA = studentA.result.subjectResults.find(s => s.subjectId === subject.id);
            const subB = studentB.result.subjectResults.find(s => s.subjectId === subject.id);

            const avgA = subA ? subA.average : 0;
            const avgB = subB ? subB.average : 0;
            const diff = avgA - avgB;

            const classA = diff > 1e-9 ? "score-winner" : "";
            const classB = diff < -1e-9 ? "score-winner" : "";

            const componentsA = subA
                ? `<small class="component-scores">CC: ${subA.scores[0].toFixed(1)} · GK: ${subA.scores[1].toFixed(1)} · CK: ${subA.scores[2].toFixed(1)}</small>`
                : "";
            const componentsB = subB
                ? `<small class="component-scores">CC: ${subB.scores[0].toFixed(1)} · GK: ${subB.scores[1].toFixed(1)} · CK: ${subB.scores[2].toFixed(1)}</small>`
                : "";

            return `
                <tr>
                    <td class="student-name">${subject.name}</td>
                    <td class="${classA}">
                        <strong>${avgA.toFixed(2)}</strong>
                        ${componentsA}
                    </td>
                    <td class="${classB}">
                        <strong>${avgB.toFixed(2)}</strong>
                        ${componentsB}
                    </td>
                    <td>${formatDiff(diff)}</td>
                </tr>
            `;
        }).join("");

        const avgDiff = studentA.result.average - studentB.result.average;
        const avgClassA = avgDiff > 1e-9 ? "score-winner" : "";
        const avgClassB = avgDiff < -1e-9 ? "score-winner" : "";

        resultContainer.innerHTML = `
            ${sameStudentNotice}
            <div class="compare-cards">
                <div class="compare-card">
                    <span class="compare-tag">Sinh viên 1</span>
                    <h3>${studentA.name}</h3>
                    <p>${studentA.id} · ${studentA.class}</p>
                    <div class="compare-meta">
                        <span>Xếp loại: <strong>${studentA.result.classification}</strong></span>
                        <span>Thứ hạng: <strong>#${studentA.rank}</strong></span>
                        <span>Học bổng (${studentA.scholarshipGroup}): <strong>${formatCurrency(studentA.scholarship)}</strong></span>
                    </div>
                </div>
                <div class="compare-card">
                    <span class="compare-tag compare-tag-b">Sinh viên 2</span>
                    <h3>${studentB.name}</h3>
                    <p>${studentB.id} · ${studentB.class}</p>
                    <div class="compare-meta">
                        <span>Xếp loại: <strong>${studentB.result.classification}</strong></span>
                        <span>Thứ hạng: <strong>#${studentB.rank}</strong></span>
                        <span>Học bổng (${studentB.scholarshipGroup}): <strong>${formatCurrency(studentB.scholarship)}</strong></span>
                    </div>
                </div>
            </div>

            <div class="table-wrapper">
                <table class="compare-table">
                    <thead>
                        <tr>
                            <th>Môn học / Chỉ số</th>
                            <th>${studentA.name} (${studentA.id})</th>
                            <th>${studentB.name} (${studentB.id})</th>
                            <th>Chênh lệch (SV1 - SV2)</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${rowsHtml}
                        <tr class="compare-total-row">
                            <td class="student-name">Điểm trung bình học kỳ</td>
                            <td class="average-score ${avgClassA}">${studentA.result.average.toFixed(2)}</td>
                            <td class="average-score ${avgClassB}">${studentB.result.average.toFixed(2)}</td>
                            <td>${formatDiff(avgDiff)}</td>
                        </tr>
                    </tbody>
                </table>
            </div>
        `;
    }

    selectA.addEventListener("change", renderComparison);
    selectB.addEventListener("change", renderComparison);

    swapBtn.addEventListener("click", () => {
        const temp = selectA.value;
        selectA.value = selectB.value;
        selectB.value = temp;
        renderComparison();
    });

    function refresh() {
        populateSelects();
        renderComparison();
    }

    refresh();

    return { refresh };
}
