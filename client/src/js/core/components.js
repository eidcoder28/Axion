import templates from "@app/core/templates.js";

class AppFooter extends HTMLElement {
    connectedCallback() {
        this.innerHTML = templates.appFooter();
    }
}

class AppHeader extends HTMLElement {
    connectedCallback() {
        this.innerHTML = templates.appHeader();
    }
}

customElements.define("app-footer", AppFooter);
customElements.define("app-header", AppHeader);