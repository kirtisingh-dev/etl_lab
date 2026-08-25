/* =========================================================
   DEVELOPER COMMAND CENTER
   MAIN APPLICATION JAVASCRIPT
========================================================= */


/* =========================================================
   DOM ELEMENTS
========================================================= */

const body = document.body;

const sidebar =
    document.getElementById("sidebar");

const mobileMenuBtn =
    document.getElementById("mobileMenuBtn");

const mobileOverlay =
    document.getElementById("mobileOverlay");

const themeToggle =
    document.getElementById("themeToggle");

const projectsGrid =
    document.getElementById("projectsGrid");

const projectSearch =
    document.getElementById("projectSearch");

const emptyProjects =
    document.getElementById("emptyProjects");

const currentPage =
    document.getElementById("currentPage");

const backToTop =
    document.getElementById("backToTop");

const contactForm =
    document.getElementById("contactForm");

const terminalRestart =
    document.getElementById("terminalRestart");


/* =========================================================
   DYNAMIC PERSONAL INFORMATION
========================================================= */

function loadPersonalInformation() {

    const name =
        portfolioData.student.name;

    const sidebarName =
        document.getElementById("sidebarName");

    const heroName =
        document.getElementById("heroName");


    if (sidebarName) {
        sidebarName.textContent = name;
    }


    if (heroName) {
        heroName.textContent = name;
    }


    /* Update social links */

    const socialLinks =
        document.querySelectorAll(".social-links a");


    if (socialLinks.length >= 3) {

        socialLinks[0].href =
            portfolioData.social.github;

        socialLinks[1].href =
            portfolioData.social.linkedin;

        socialLinks[2].href =
            portfolioData.social.email;

    }


    /* Update contact information */

    const contactLinks =
        document.querySelectorAll(".contact-links a");


    if (contactLinks.length >= 3) {

        contactLinks[0].href =
            portfolioData.social.email;

        contactLinks[1].href =
            portfolioData.social.github;

        contactLinks[2].href =
            portfolioData.social.linkedin;

    }

}


/* =========================================================
   PROJECT COUNTER
========================================================= */

function updateProjectCount() {

    const projectCount =
        document.getElementById("projectCount");


    if (projectCount) {

        projectCount.textContent =
            String(projects.length).padStart(2, "0");

    }

}


/* =========================================================
   TECHNOLOGY COUNTER
========================================================= */

function updateTechnologyCount() {

    const technologyCount =
        document.getElementById("technologyCount");


    if (!technologyCount) {
        return;
    }


    const allSkills = [

        ...portfolioData.skills.languages,

        ...portfolioData.skills.web,

        ...portfolioData.skills.data,

        ...portfolioData.skills.database,

        ...portfolioData.skills.tools

    ];


    const uniqueSkills =
        [...new Set(allSkills)];


    technologyCount.textContent =
        `${uniqueSkills.length}+`;

}


/* =========================================================
   PROJECT CARD
========================================================= */

function createProjectCard(project, index) {

    const article =
        document.createElement("article");


    article.className =
        "project-card";


    const projectNumber =
        String(index + 1).padStart(3, "0");


    const technologiesHTML =
        project.technologies
            .map(
                technology =>
                    `<span>${technology}</span>`
            )
            .join("");


    article.innerHTML = `

        <div class="project-top">

            <span class="project-id">
                PROJECT-${projectNumber}
            </span>

            <span class="project-status">
                ${project.status}
            </span>

        </div>


        <h3>
            ${project.title}
        </h3>


        <p>
            ${project.description}
        </p>


        <div class="project-tech">

            ${technologiesHTML}

        </div>


        <div class="project-actions">

            <a
                href="${project.github}"
                target="_blank"
                rel="noopener noreferrer"
            >
                <i class="fa-brands fa-github"></i>
                GitHub
            </a>


            <a
                href="${project.live}"
                target="_blank"
                rel="noopener noreferrer"
            >
                <i class="fa-solid fa-arrow-up-right-from-square"></i>
                Live Demo
            </a>

        </div>

    `;


    return article;

}


/* =========================================================
   RENDER PROJECTS
========================================================= */

function renderProjects(
    selectedCategory = "all",
    searchTerm = ""
) {

    if (!projectsGrid) {
        return;
    }


    projectsGrid.innerHTML = "";


    const normalizedSearch =
        searchTerm
            .trim()
            .toLowerCase();


    const filteredProjects =
        projects.filter(project => {

            const matchesCategory =
                selectedCategory === "all" ||
                project.category.includes(
                    selectedCategory
                );


            const searchableText = [

                project.title,

                project.description,

                project.status,

                ...project.technologies,

                ...project.category

            ]
                .join(" ")
                .toLowerCase();


            const matchesSearch =
                normalizedSearch === "" ||
                searchableText.includes(
                    normalizedSearch
                );


            return (
                matchesCategory &&
                matchesSearch
            );

        });


    if (filteredProjects.length === 0) {

        emptyProjects.hidden = false;

        return;

    }


    emptyProjects.hidden = true;


    filteredProjects.forEach(
        (project, index) => {

            const card =
                createProjectCard(
                    project,
                    index
                );

            projectsGrid.appendChild(card);

        }
    );

}


/* =========================================================
   PROJECT FILTERS
========================================================= */

function setupProjectFilters() {

    const filterButtons =
        document.querySelectorAll(
            ".filter-btn"
        );


    filterButtons.forEach(button => {

        button.addEventListener(
            "click",
            () => {

                filterButtons.forEach(
                    btn =>
                        btn.classList.remove(
                            "active"
                        )
                );


                button.classList.add(
                    "active"
                );


                const category =
                    button.dataset.filter;


                renderProjects(
                    category,
                    projectSearch
                        ? projectSearch.value
                        : ""
                );

            }
        );

    });

}


/* =========================================================
   PROJECT SEARCH
========================================================= */

function setupProjectSearch() {

    if (!projectSearch) {
        return;
    }


    projectSearch.addEventListener(
        "input",
        () => {

            const activeFilter =
                document.querySelector(
                    ".filter-btn.active"
                );


            const category =
                activeFilter
                    ? activeFilter.dataset.filter
                    : "all";


            renderProjects(
                category,
                projectSearch.value
            );

        }
    );

}


/* =========================================================
   THEME
========================================================= */

function setTheme(theme) {

    if (theme === "light") {

        body.classList.add(
            "light-theme"
        );

        if (themeToggle) {

            themeToggle.innerHTML =
                '<i class="fa-solid fa-sun"></i>';

        }

    } else {

        body.classList.remove(
            "light-theme"
        );

        if (themeToggle) {

            themeToggle.innerHTML =
                '<i class="fa-solid fa-moon"></i>';

        }

    }


    localStorage.setItem(
        "portfolio-theme",
        theme
    );

}


/* =========================================================
   LOAD SAVED THEME
========================================================= */

function loadTheme() {

    const savedTheme =
        localStorage.getItem(
            "portfolio-theme"
        );


    if (savedTheme) {

        setTheme(savedTheme);

        return;

    }


    const prefersLight =
        window.matchMedia &&
        window.matchMedia(
            "(prefers-color-scheme: light)"
        ).matches;


    setTheme(
        prefersLight
            ? "light"
            : "dark"
    );

}


/* =========================================================
   THEME TOGGLE
========================================================= */

function setupThemeToggle() {

    if (!themeToggle) {
        return;
    }


    themeToggle.addEventListener(
        "click",
        () => {

            const isLight =
                body.classList.contains(
                    "light-theme"
                );


            setTheme(
                isLight
                    ? "dark"
                    : "light"
            );

        }
    );

}


/* =========================================================
   MOBILE SIDEBAR
========================================================= */

function openMobileSidebar() {

    if (!sidebar) {
        return;
    }


    sidebar.classList.add(
        "mobile-open"
    );


    if (mobileOverlay) {

        mobileOverlay.classList.add(
            "active"
        );

    }


    body.classList.add(
        "menu-open"
    );

}


function closeMobileSidebar() {

    if (!sidebar) {
        return;
    }


    sidebar.classList.remove(
        "mobile-open"
    );


    if (mobileOverlay) {

        mobileOverlay.classList.remove(
            "active"
        );

    }


    body.classList.remove(
        "menu-open"
    );

}


/* =========================================================
   MOBILE MENU
========================================================= */

function setupMobileMenu() {

    if (mobileMenuBtn) {

        mobileMenuBtn.addEventListener(
            "click",
            openMobileSidebar
        );

    }


    if (mobileOverlay) {

        mobileOverlay.addEventListener(
            "click",
            closeMobileSidebar
        );

    }


    const navLinks =
        document.querySelectorAll(
            ".nav-link"
        );


    navLinks.forEach(link => {

        link.addEventListener(
            "click",
            closeMobileSidebar
        );

    });

}


/* =========================================================
   ACTIVE NAVIGATION
========================================================= */

function setupActiveNavigation() {

    const sections =
        document.querySelectorAll(
            "section[id]"
        );


    const navLinks =
        document.querySelectorAll(
            ".nav-link"
        );


    const observer =
        new IntersectionObserver(
            entries => {

                entries.forEach(entry => {

                    if (!entry.isIntersecting) {
                        return;
                    }


                    const sectionId =
                        entry.target.id;


                    navLinks.forEach(
                        link => {

                            link.classList.toggle(
                                "active",
                                link.getAttribute(
                                    "href"
                                ) ===
                                `#${sectionId}`
                            );

                        }
                    );


                    updateBreadcrumb(
                        sectionId
                    );

                });

            },
            {
                rootMargin:
                    "-25% 0px -65% 0px"
            }
        );


    sections.forEach(section => {

        observer.observe(section);

    });

}


/* =========================================================
   BREADCRUMB
========================================================= */

function updateBreadcrumb(
    sectionName
) {

    if (!currentPage) {
        return;
    }


    currentPage.textContent =
        sectionName
            .replace(/-/g, " ")
            .toLowerCase();

}


/* =========================================================
   BACK TO TOP
========================================================= */

function setupBackToTop() {

    if (!backToTop) {
        return;
    }


    backToTop.addEventListener(
        "click",
        () => {

            window.scrollTo({

                top: 0,

                behavior: "smooth"

            });

        }
    );

}


/* =========================================================
   CONTACT FORM
========================================================= */

function setupContactForm() {

    if (!contactForm) {
        return;
    }


    contactForm.addEventListener(
        "submit",
        event => {

            event.preventDefault();


            const name =
                document.getElementById(
                    "name"
                ).value.trim();


            const email =
                document.getElementById(
                    "email"
                ).value.trim();


            const message =
                document.getElementById(
                    "message"
                ).value.trim();


            if (
                !name ||
                !email ||
                !message
            ) {

                alert(
                    "Please fill in all fields."
                );

                return;

            }


            alert(
                `Thanks ${name}! Your message has been prepared.`
            );


            contactForm.reset();

        }
    );

}


/* =========================================================
   TERMINAL RESTART
========================================================= */

function setupTerminal() {

    if (!terminalRestart) {
        return;
    }


    terminalRestart.addEventListener(
        "click",
        () => {

            terminalRestart.textContent =
                "restarting...";


            setTimeout(
                () => {

                    terminalRestart.textContent =
                        "restart";

                },
                800
            );

        }
    );

}


/* =========================================================
   SCROLL REVEAL
========================================================= */

function setupScrollReveal() {

    const elements =
        document.querySelectorAll(
            ".section, .stat-card, .project-card"
        );


    const observer =
        new IntersectionObserver(
            entries => {

                entries.forEach(entry => {

                    if (
                        entry.isIntersecting
                    ) {

                        entry.target.classList.add(
                            "visible"
                        );

                        observer.unobserve(
                            entry.target
                        );

                    }

                });

            },
            {
                threshold: 0.08
            }
        );


    elements.forEach(element => {

        observer.observe(element);

    });

}


/* =========================================================
   KEYBOARD SHORTCUT
========================================================= */

function setupKeyboardShortcuts() {

    document.addEventListener(
        "keydown",
        event => {

            /* ESC closes mobile menu */

            if (
                event.key === "Escape"
            ) {

                closeMobileSidebar();

            }


            /* Ctrl + K focuses project search */

            if (
                event.ctrlKey &&
                event.key.toLowerCase() === "k"
            ) {

                event.preventDefault();


                if (projectSearch) {

                    projectSearch.focus();

                }

            }

        }
    );

}


/* =========================================================
   INITIALIZE APPLICATION
========================================================= */

function initializePortfolio() {

    loadPersonalInformation();

    updateProjectCount();

    updateTechnologyCount();

    renderProjects();

    setupProjectFilters();

    setupProjectSearch();

    loadTheme();

    setupThemeToggle();

    setupMobileMenu();

    setupActiveNavigation();

    setupBackToTop();

    setupContactForm();

    setupTerminal();

    setupScrollReveal();

    setupKeyboardShortcuts();

}


/* =========================================================
   START
========================================================= */

if (
    document.readyState ===
    "loading"
) {

    document.addEventListener(
        "DOMContentLoaded",
        initializePortfolio
    );

} else {

    initializePortfolio();

}