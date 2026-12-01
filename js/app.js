import { loadData } from "./data-loader.js";
import {
    buildStudentRecords,
    sortStudentsByVietnameseName
} from "./grade-calculator.js";
import { renderStudentList } from "./student-list.js";
import { setupStudentModal } from "./student-modal.js";
import { renderStatistics } from "./statistics.js";
import { setupComparisonView } from "./compare.js";

const VIEW_HASH_MAP = {
    "#bang-diem": "grades",
    "#thong-ke": "statistics",
    "#so-sanh": "compare"
};

const HASH_VIEW_MAP = {
    grades: "#bang-diem",
    statistics: "#thong-ke",
    compare: "#so-sanh"
};

function setupNavigation() {
    const navButtons = document.querySelectorAll(".nav-tab[data-view]");
    const viewSections = document.querySelectorAll(".view-section[data-view-panel]");

    function switchView(viewName, updateHash = true) {
        navButtons.forEach(btn => {
            const isActive = btn.dataset.view === viewName;
            btn.classList.toggle("active", isActive);
            btn.setAttribute("aria-current", isActive ? "page" : "false");
        });

        viewSections.forEach(section => {
            section.hidden = section.dataset.viewPanel !== viewName;
        });

        if (updateHash && HASH_VIEW_MAP[viewName]) {
            const targetHash = HASH_VIEW_MAP[viewName];
            if (window.location.hash !== targetHash) {
                history.replaceState(null, "", targetHash);
            }
        }
    }

    navButtons.forEach(btn => {
        btn.addEventListener("click", () => {
            switchView(btn.dataset.view, true);
        });
    });

    window.addEventListener("hashchange", () => {
        const view = VIEW_HASH_MAP[window.location.hash] || "grades";
        switchView(view, false);
    });

    const initialView = VIEW_HASH_MAP[window.location.hash] || "grades";
    switchView(initialView, false);
}

async function init() {
    const loadingMessage = document.getElementById("loadingMessage");
    const errorMessage = document.getElementById("errorMessage");
    const searchInput = document.getElementById("searchInput");
    const sortSelect = document.getElementById("sortSelect");

    setupNavigation();

    try {
        const { students, subjects, grades } = await loadData();
        let records = buildStudentRecords(students, subjects, grades);

        function getFilteredAndSortedRecords() {
            const keyword = searchInput.value.trim().toLowerCase();

            let filtered = records.filter(record =>
                record.id.toLowerCase().includes(keyword) ||
                record.name.toLowerCase().includes(keyword)
            );

            const sortMode = sortSelect.value;
            if (sortMode === "name-asc") {
                filtered = sortStudentsByVietnameseName(filtered);
            } else if (sortMode === "rank-asc") {
                filtered = [...filtered].sort(
                    (a, b) => (a.rank ?? Number.MAX_SAFE_INTEGER) - (b.rank ?? Number.MAX_SAFE_INTEGER)
                );
            }

            return filtered;
        }

        function renderAllViews(comparisonController) {
            renderStudentList(getFilteredAndSortedRecords(), records, subjects);
            renderStatistics(records, subjects);
            if (comparisonController) {
                comparisonController.refresh();
            }
        }

        const comparisonController = setupComparisonView(() => records, subjects);

        setupStudentModal({
            getRecords: () => records,
            subjects,
            onSaveScores: () => {
                records = buildStudentRecords(students, subjects, grades);
                renderAllViews(comparisonController);
            }
        });

        renderAllViews(comparisonController);

        searchInput.addEventListener("input", () => {
            renderStudentList(getFilteredAndSortedRecords(), records, subjects);
        });

        sortSelect.addEventListener("change", () => {
            renderStudentList(getFilteredAndSortedRecords(), records, subjects);
        });

        loadingMessage.hidden = true;
    } catch (error) {
        loadingMessage.hidden = true;
        errorMessage.hidden = false;
        errorMessage.textContent = error.message;
        console.error(error);
    }
}

init();
