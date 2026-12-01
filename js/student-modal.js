import { formatCurrency } from "./grade-calculator.js";

export function setupStudentModal({ getRecords, subjects, onSaveScores }) {
    const modal = document.getElementById("studentModal");
    const detail = document.getElementById("studentDetail");
    const tableBody = document.getElementById("studentTableBody");

    let currentStudentId = null;
    let editingSubjectId = null;
    let feedbackMessage = null;

    function closeModal() {
        modal.hidden = true;
        currentStudentId = null;
        editingSubjectId = null;
        feedbackMessage = null;
    }

    function renderModalContent() {
        if (!currentStudentId) return;

        const records = getRecords();
        const record = records.find(item => item.id === currentStudentId);
        if (!record || !record.result) return;

        const result = record.result;
        const feedbackHtml = feedbackMessage
            ? `<div class="modal-feedback ${feedbackMessage.type}">${feedbackMessage.text}</div>`
            : "";

        detail.innerHTML = `
            <div class="student-info">
                <p><strong>Mã sinh viên:</strong> ${record.id}</p>
                <p><strong>Họ và tên:</strong> ${record.name}</p>
                <p><strong>Lớp:</strong> ${record.class}</p>
                <p><strong>Email:</strong> ${record.email}</p>
            </div>

            <div class="modal-section-header">
                <h3>Chi tiết điểm các môn</h3>
                <span class="modal-hint">Nhấn "Sửa" để cập nhật 3 điểm thành phần của một môn học.</span>
            </div>

            ${feedbackHtml}

            <div class="table-wrapper">
                <table class="detail-table">
                    <thead>
                        <tr>
                            <th>Môn học</th>
                            <th>Chuyên cần (10%)</th>
                            <th>Giữa kỳ (30%)</th>
                            <th>Cuối kỳ (60%)</th>
                            <th>Điểm TB</th>
                            <th>Thao tác</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${result.subjectResults.map(item => {
                            const isEditing = editingSubjectId === item.subjectId;

                            if (isEditing) {
                                return `
                                    <tr class="editing-row" data-subject-row="${item.subjectId}">
                                        <td class="student-name">${item.subjectName}</td>
                                        <td>
                                            <input type="number" class="score-input" data-score-index="0"
                                                min="0" max="10" step="0.1" value="${item.scores[0]}"
                                                aria-label="Điểm chuyên cần ${item.subjectName}">
                                        </td>
                                        <td>
                                            <input type="number" class="score-input" data-score-index="1"
                                                min="0" max="10" step="0.1" value="${item.scores[1]}"
                                                aria-label="Điểm giữa kỳ ${item.subjectName}">
                                        </td>
                                        <td>
                                            <input type="number" class="score-input" data-score-index="2"
                                                min="0" max="10" step="0.1" value="${item.scores[2]}"
                                                aria-label="Điểm cuối kỳ ${item.subjectName}">
                                        </td>
                                        <td class="average-score">${item.average.toFixed(2)}</td>
                                        <td class="action-cell">
                                            <button type="button" class="btn-save" data-save-subject="${item.subjectId}">Lưu</button>
                                            <button type="button" class="btn-cancel" data-cancel-edit>Hủy</button>
                                        </td>
                                    </tr>
                                `;
                            }

                            return `
                                <tr>
                                    <td class="student-name">${item.subjectName}</td>
                                    <td>${item.scores[0].toFixed(1)}</td>
                                    <td>${item.scores[1].toFixed(1)}</td>
                                    <td>${item.scores[2].toFixed(1)}</td>
                                    <td class="${item.average < 5 ? "score-fail" : "average-score"}">${item.average.toFixed(2)}</td>
                                    <td class="action-cell">
                                        <button type="button" class="btn-edit" data-edit-subject="${item.subjectId}">Sửa</button>
                                    </td>
                                </tr>
                            `;
                        }).join("")}
                    </tbody>
                </table>
            </div>

            <div class="result-summary">
                <p>
                    <strong>Điểm trung bình học kỳ:</strong>
                    ${result.average.toFixed(2)}
                </p>
                <p>
                    <strong>Xếp loại:</strong>
                    ${result.classification}
                </p>
                <p>
                    <strong>Thứ hạng học bổng:</strong>
                    #${record.rank} / ${records.filter(r => r.result !== null).length}
                </p>
                <p>
                    <strong>Nhóm học bổng:</strong>
                    ${record.scholarshipGroup}
                </p>
                <p>
                    <strong>Học bổng:</strong>
                    ${formatCurrency(record.scholarship)}
                </p>
            </div>
        `;

        if (editingSubjectId) {
            const firstInput = detail.querySelector('.score-input[data-score-index="0"]');
            if (firstInput) {
                firstInput.focus();
                firstInput.select();
            }
        }
    }

    function saveEditingSubject(subjectId) {
        const row = detail.querySelector(`tr[data-subject-row="${subjectId}"]`);
        if (!row) return;

        const inputs = [0, 1, 2].map(idx =>
            row.querySelector(`.score-input[data-score-index="${idx}"]`)
        );

        const parsedScores = inputs.map(input => {
            const raw = input.value.trim();
            if (raw === "") return NaN;
            return Number(raw);
        });

        const isValid = parsedScores.every(
            val => Number.isFinite(val) && val >= 0 && val <= 10
        );

        if (!isValid) {
            feedbackMessage = {
                type: "error",
                text: "Vui lòng nhập đầy đủ 3 điểm thành phần hợp lệ trong khoảng từ 0 đến 10."
            };
            renderModalContent();
            return;
        }

        const record = getRecords().find(item => item.id === currentStudentId);
        if (!record || !record.grade) return;

        record.grade.scores[subjectId] = parsedScores;
        editingSubjectId = null;

        const subjectObj = subjects.find(s => s.id === subjectId);
        const subjectLabel = subjectObj ? subjectObj.name : subjectId;

        onSaveScores();

        feedbackMessage = {
            type: "success",
            text: `Đã cập nhật điểm môn "${subjectLabel}" và tự động tính lại điểm TB, xếp loại, học bổng.`
        };
        renderModalContent();
    }

    tableBody.addEventListener("click", event => {
        const button = event.target.closest("[data-student-id]");
        if (!button) return;

        currentStudentId = button.dataset.studentId;
        editingSubjectId = null;
        feedbackMessage = null;
        renderModalContent();
        modal.hidden = false;
    });

    detail.addEventListener("click", event => {
        const editBtn = event.target.closest("[data-edit-subject]");
        if (editBtn) {
            editingSubjectId = editBtn.dataset.editSubject;
            feedbackMessage = null;
            renderModalContent();
            return;
        }

        const cancelBtn = event.target.closest("[data-cancel-edit]");
        if (cancelBtn) {
            editingSubjectId = null;
            feedbackMessage = null;
            renderModalContent();
            return;
        }

        const saveBtn = event.target.closest("[data-save-subject]");
        if (saveBtn) {
            saveEditingSubject(saveBtn.dataset.saveSubject);
        }
    });

    detail.addEventListener("keydown", event => {
        if (event.key === "Enter" && event.target.classList.contains("score-input") && editingSubjectId) {
            event.preventDefault();
            saveEditingSubject(editingSubjectId);
        }
    });

    document.getElementById("closeModal").addEventListener("click", closeModal);

    modal.addEventListener("click", event => {
        if (event.target.hasAttribute("data-close-modal")) {
            closeModal();
        }
    });

    document.addEventListener("keydown", event => {
        if (event.key === "Escape" && !modal.hidden) {
            if (editingSubjectId) {
                editingSubjectId = null;
                feedbackMessage = null;
                renderModalContent();
            } else {
                closeModal();
            }
        }
    });
}
