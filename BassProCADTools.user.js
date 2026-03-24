// ==UserScript==
// @name         BassProCADTools
// @namespace    https://tampermonkey.net/
// @version      1.3
// @description  Adds search, SKU copy, and product info copy tools on basspro.ca
// @match        https://www.basspro.ca/*
// @grant        none
// @run-at       document-end
// @require      https://cdn.jsdelivr.net/npm/jsbarcode@3.12.3/dist/JsBarcode.all.min.js
// ==/UserScript==

(function () {
    'use strict';

    // SPA-safe re-injection
    setInterval(() => {
        try {
            inject();
        } catch (e) {}
    }, 1000);
})();

function inject() {
    /* ==========================
       SKU CONTAINER
       ========================== */
    const article =
        document.querySelector('[class*="styles_SkuNoSale"]') ||
        document.querySelector('[class*="styles_Sku"]');

    if (!article || document.getElementById('copySKUButton')) return;

    article.style.display = 'inline-flex';

    /* ==========================
       SKU EXTRACTION
       ========================== */
    let bpssku = article.textContent.split('SKU: ')[1];
    if (!bpssku) {
        bpssku = 'N/A';
    } else {
        bpssku = bpssku.replace(/\D/g, '');
        navigator.clipboard.writeText(bpssku).catch(() => {});
    }

    /* ==========================
       COPY SKU BUTTON
       ========================== */
    const copyDiv = document.createElement('div');
    copyDiv.id = 'copyButtonDiv';
    copyDiv.style.marginLeft = '10px';
    copyDiv.innerHTML = `
        <button id="copySKUButton" value="${bpssku}">
            Copy SKU
        </button>
    `;

    copyDiv.querySelector('button').onclick = function () {
        navigator.clipboard.writeText(this.value);
    };

    article.appendChild(copyDiv);

    /* ==========================
       BARCODE
       ========================== */

     if (!document.getElementById('barcode') && bpssku !== 'N/A') {
        let div = document.createElement('div');
        div.id = "barcodeDiv";

        let svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
        svg.id = 'barcode';
        div.appendChild(svg);
        article.appendChild(div);

        // Call JsBarcode to render the SKU
        JsBarcode("#barcode", bpssku, {
            format: "CODE128",
            width: 1.5,
            height: 22,
            margin: 0,
            marginLeft: 10,
            displayValue: false // Hide text since SKU is already on page
        });
    }

    /* ==========================
       PRODUCT NAME
       ========================== */
    const productNameNode =
        document.querySelector('[class*="styles_DisplayName"]');

    if (!productNameNode) return;

    const fullProductName = productNameNode.textContent.trim();
    const productNameClean = fullProductName.replace(/[^a-zA-Z0-9 -]/g, '');

    const productNameBox =
        document.querySelector('[class*="styles_ProductTitle"]');

    if (!productNameBox) return;

    productNameBox.style.display = 'block';

    /* ==========================
       SEARCH BUTTON
       ========================== */
    const existingSearchButton = document.getElementById('search-button');

    if (!existingSearchButton || existingSearchButton.dataset.sku !== bpssku) {
        existingSearchButton?.remove();

        const btn = createSearchButton(
            bpssku,
            createBPSURL(productNameClean)
        );

        btn.dataset.sku = bpssku;
        productNameBox.prepend(btn);
    }

    /* ==========================
       PRICE EXTRACTION
       ========================== */
    let pricePrimary = '';
    let priceSecondary = '';

    const priceBlock =
        document.querySelector('[class*="styles_displayPrice"]');

    if (priceBlock) {
        const prices = priceBlock.textContent.match(/\d+,*\d*(\.\d+)?/g) || [];
        pricePrimary = prices[0] || '';
        priceSecondary = prices[1] || '';
    }

    /* ==========================
       COPY INFO BUTTON
       ========================== */
    const existingCopyInfoButton =
        document.getElementById('copy-info-button');

    if (!existingCopyInfoButton || existingCopyInfoButton.dataset.sku !== bpssku) {
        existingCopyInfoButton?.remove();

        const btn = createCopyInfoButton(
            fullProductName,
            bpssku,
            pricePrimary,
            priceSecondary
        );

        btn.dataset.sku = bpssku;
        productNameBox.prepend(btn);
    }
}

/* ==========================
   HELPERS
   ========================== */

function createBPSURL(productName) {
    return (
        'https://www.basspro.com/shop/en/SearchDisplay?categoryId=&searchTerm=' +
        productName.replaceAll(' ', '+')
    );
}

function createSearchButton(bpssku, BPSURL) {
    const button = document.createElement('button');
    button.id = 'search-button';
    button.dataset.sku = bpssku;
    button.textContent = 'Search on basspro.com';
    button.onclick = () => window.open(BPSURL, '_blank');

    styleButton(button);
    return button;
}

function createCopyInfoButton(productName, bpssku, pricePrimary, priceSecondary) {
    const button = document.createElement('button');
    button.id = 'copy-info-button';
    button.dataset.sku = bpssku;

    const info = priceSecondary
        ? `${productName}^${bpssku}^${pricePrimary}^${priceSecondary}`
        : `${productName}^${bpssku}^${pricePrimary}`;

    button.textContent = 'Copy Info';
    button.onclick = () => navigator.clipboard.writeText(info);

    styleButton(button);
    button.style.marginRight = '10px';

    return button;
}

function styleButton(button) {
    button.style.backgroundColor = '#4f6b57';
    button.style.color = '#ebefe7';
    button.style.textTransform = 'uppercase';
    button.style.border = '0';
    button.style.padding = '5px 10px';
    button.style.marginBottom = '10px';
    button.style.cursor = 'pointer';

    button.addEventListener('mouseover', () => {
        button.style.backgroundColor = '#213629';
    });

    button.addEventListener('mouseout', () => {
        button.style.backgroundColor = '#4f6b57';
    });
}
