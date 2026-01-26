javascript: (()=> {
    const reportData = {"Conforming": 0, "Empty": 0, "Hidden": 0, "No alt": 0, "No real content": 0};
    let idIndex = 0;
    const paragraphMarginValue = 4;
    const paragraphBorderValue = 1;
    const paragraphMargin = `${paragraphMarginValue}px`;
    const paragraphBorder = `${paragraphBorderValue}px`;
    const borderPaddingAdjustment = paragraphBorderValue * 2 + paragraphMarginValue;

    function getAltDisplay(alt, overlay, element) {
        /* TO-DO: Check for aria-hidden/presentation, videos etc. */
        let isAltDefinitelyWrong = false;
        let altString = ``;
        const errorStringPrefix = `<span aria-hidden="true">❌</span><span class="atiVisuallyHidden">Error:</span>`;
        const cautionStringPrefix = `<span aria-hidden="true">⚠️</span><span class="atiVisuallyHidden">Caution:</span>`;
        const infoStringPrefix = `<span aria-hidden="true">ⓘ</span><span class="atiVisuallyHidden">Information:</span>`;
        const isAriaHidden = element.getAttribute("aria-hidden") === "true";
        if (isAriaHidden) {
            reportData["Hidden"] += 1;
            altString = `${infoStringPrefix}<span class="atiEmphasised"> This image is "aria-hidden" from assistive technologies - should it be?</span>`;
            overlay.style.setProperty("--overlayBackgroundColor", "rgba(200, 200, 200, 0.5)");
            overlay.style.setProperty("--overlayBorder", "3px dotted rgba(0,0,0,1)");
        }
        else if (alt === null) {
            isAltDefinitelyWrong = true;
            reportData["No alt"] += 1;
            altString = `${errorStringPrefix}<span class="atiEmphasised"> No alt attribute.</span>`;
            overlay.style.setProperty("--overlayBackgroundColor", "rgba(255, 0, 0, 0.5)");
            overlay.style.setProperty("--overlayBorder", "3px solid rgba(0,0,0,1)");
        }
        else if (alt.length === 0) {
            reportData["Empty"] += 1;
            altString = `alt="" <br/>${cautionStringPrefix}<span class="atiEmphasised"> Is this image intended to be decorative? If not, the alt value shouldn't be an empty string.</span>`;
            overlay.style.setProperty("--overlayBackgroundColor", "rgba(255, 255, 0, 0.5)");
            overlay.style.setProperty("--overlayBorder", "3px dashed rgba(0,0,0,1)");
        }
        else if (!/[a-zA-Z0-9]/.test(alt.trim())) {
            reportData["No real content"] += 1;
            altString = `alt="${alt}" <br/>${errorStringPrefix}<span class="atiEmphasised"> Alt contains no information/letters or numbers.</span>`;
            isAltDefinitelyWrong = true;
            overlay.style.setProperty("--overlayBackgroundColor", "rgba(255, 0, 0, 0.5)");
            overlay.style.setProperty("--overlayBorder", "3px solid rgba(0,0,0,1)");
        }
        else {
            reportData["Conforming"] += 1;
            altString = `${infoStringPrefix} alt="${alt}"`;
            overlay.style.setProperty("--overlayBackgroundColor", "rgba(255, 255, 255, 0.5)");
            overlay.style.setProperty("--overlayBorder", "3px solid rgba(0,0,0,1)");
        }

        return {"altString": altString, "isAltDefinitelyWrong": isAltDefinitelyWrong};
    }

    function getDocumentCoordinates(element) {
        let top = 0;
        let left = 0;
        while (element) {
            top += element.offsetTop;
            left += element.offsetLeft;
            element = element.offsetParent;
        }
        return { top, left };
    }

    function createImgOverlay(element, alt) {
        const width = element.offsetWidth;
        const height = element.offsetHeight;
        const coordinates = getDocumentCoordinates(element);
        /* Doesn't handle carousels very well. */
        let overlayId = "";
        if (element.getAttribute("id") !== null) {
            overlayId = `${element.getAttribute("id")}Overlay`;
        }
        else {
            overlayId = `imageOverlay${idIndex}`;
            idIndex++;
        }

        const overlay = document.createElement("div");
        overlay.setAttribute("id", overlayId);
        overlay.classList.add("atiOverlay");
        overlay.style.width = `${width}px`;
        overlay.style.height = `${height}px`;
        overlay.style.top = `${coordinates.top}px`;
        overlay.style.left = `${coordinates.left}px`;
        overlay.style.position = "absolute";
        overlay.style.zIndex = "9998";

        const altParagraph = document.createElement("p");
        altParagraph.classList.add("atiOverlayParagraph");
        altParagraph.style.setProperty("maxHeight", `${height - borderPaddingAdjustment}px`);
        altParagraph.style.setProperty("maxWidth", `${width - borderPaddingAdjustment}px`);
        const altInfo = getAltDisplay(alt, overlay, element);
        altParagraph.innerHTML = altInfo.altString;
        overlay.appendChild(altParagraph);
        document.body.appendChild(overlay);
    }

    function createReport() {
        const reportBody = document.createElement("div");
        reportBody.classList.add("atiReport");
        for (const [key, value] of Object.entries(reportData)) {
            const dataLine = document.createElement("div");
            dataLine.classList.add("atiReportDataLine");
            const dataValue = document.createElement("span");
            dataValue.classList.add("atiReportDataValue");
            dataValue.innerText = value + " ";
            dataLine.appendChild(dataValue);
            const dataName = document.createElement("span");
            dataName.classList.add("atiReportDataName");
            dataName.innerText = key;
            dataLine.appendChild(dataName);

            reportBody.appendChild(dataLine);
        }
        return reportBody;
    }
    
    function toggleStatsDisplay(statsBlock) {
        if (statsBlock.style.display === "none") {
            statsBlock.style.display = "block";
        } else {
            statsBlock.style.display = "none";
        }
    }

    let existingOverlays = document.getElementsByClassName("atiOverlay");
    if (existingOverlays && existingOverlays.length > 0) {
        idIndex = 0;
        while (existingOverlays.length > 0) {
            existingOverlays[0].parentNode.removeChild(existingOverlays[0]);
        }
    }

    document.querySelectorAll("img[loading='lazy']").forEach(img => {
        console.log("Image loading attribute before change attempt is", img.getAttribute("loading"));
        img.setAttribute("loading", "eager");
        console.log("Image loading attribute after change attempt is", img.getAttribute("loading"));
    });

    async function ensureAllImagesLoaded() {
        window.scrollTo({ top: document.body.scrollHeight, behavior: "smooth" });
        await new Promise(resolve => setTimeout(resolve, 1500));
        const images = Array.from(document.getElementsByTagName("img"));
        await Promise.all(
            images.map(img => {
                if (img.complete && img.naturalHeight !== 0) {
                    return Promise.resolve();
                }
                return new Promise(res => {
                    img.addEventListener("load", res, { once: true });
                    img.addEventListener("error", res, { once: true });
                    setTimeout(res, 5000);
                });
            })
        );
        window.scrollTo({ top: 0, behavior: "smooth" });
    }

    ensureAllImagesLoaded().then(() => {

        const imageProcessingPromises = Array.from(document.getElementsByTagName("img")).map((image) => {
            return new Promise((resolve) => {
                const processImage = () => {
                    const altText = image.getAttribute("alt");
                    createImgOverlay(image, altText);
                    resolve();
                };
                if (image.complete && image.naturalWidth !== 0) {
                    processImage();
                } else {
                    image.addEventListener("load", processImage, {once: true});
                }
            });
        });

        Promise.all(imageProcessingPromises).then(() => {
            let existingReportContainer = document.getElementsByClassName("atiReportContainer");
            console.log("existingReportContainer is", existingReportContainer);
            while (existingReportContainer.length > 0) {
                console.log("Removing ", existingReportContainer[0]);
                existingReportContainer[0].parentNode.removeChild(existingReportContainer[0]);
            }
            const reportContainer = document.createElement("div");
            reportContainer.classList.add("atiReportContainer");
            reportContainer.style.zIndex = "9999";
            const overlayToggle = document.createElement("button");
            overlayToggle.classList.add("atiButton");
            overlayToggle.innerText = "Toggle overlays";
            reportContainer.appendChild(overlayToggle);
            overlayToggle.addEventListener("click", () => {
                const overlays = Array.from(document.getElementsByClassName("atiOverlay"));
                if (overlays.length === 0) return;
                const currentlyHidden = overlays[0].style.display === "none";
                overlays.forEach(overlay => {
                    overlay.style.display = currentlyHidden ? "inline-block" : "none";
                });
            });
            const reportToggle = document.createElement("button");
            reportToggle.classList.add("atiButton");
            reportToggle.innerText = "Alt stats";
            reportToggle.style.marginTop = "0.5em";
            reportContainer.appendChild(reportToggle);
            const report = createReport();
            report.style.display = "none";
            reportToggle.addEventListener("click", () => toggleStatsDisplay(report));
            reportContainer.appendChild(report);

            document.body.insertBefore(reportContainer, document.body.firstChild);
        });
    });

    /*Check resize events and change overlays if needed. */
    function recalculateOverlays() {
        const images = Array.from(document.getElementsByTagName("img"));
        images.forEach((image, index) => {
            let overlayId;
            if (image.getAttribute("id") !== null) {
                overlayId = `${image.getAttribute("id")}Overlay`;
            } else {
                overlayId = `imageOverlay${index}`;
            }
            const overlay = document.getElementById(overlayId);
            if (!overlay) return;
            const width = image.offsetWidth;
            const height = image.offsetHeight;
            const coordinates = getDocumentCoordinates(image);

            overlay.style.width = `${width}px`;
            overlay.style.height = `${height}px`;
            overlay.style.top = `${coordinates.top}px`;
            overlay.style.left = `${coordinates.left}px`;

            const paragraph = overlay.querySelector(".atiOverlayParagraph");
            if (paragraph) {
                paragraph.style.maxHeight = `${height - borderPaddingAdjustment}px`;
                paragraph.style.maxWidth = `${width - borderPaddingAdjustment}px`;
            }
        });
    }

    window.addEventListener("resize", () => {
        recalculateOverlays();
    });


    let css = document.createElement("style");
    css.innerHTML = `
        .atiReport {
            margin-top: 0.5em;
        }
        
        .atiReportContainer {
            background-color: white;
            border: solid 5px black;
            display: flex;
            flex-direction: column;
            position: fixed;
            top: 5px;
            right: 5px;
            padding: 1em;
            z-index: 9999;
        }
        
        .atiButton {
            background-color: rgb(0, 83, 159);
            color: white;
            padding: 6px 8px;
            border: black 2px solid;
            font-family: Arial, sans-serif;
            font-size: 14px;
        }
        
        .atiButton:hover, .atiButton:focus {
            outline: 3px solid rgb(0, 83, 159);
            border: white 2px solid;
        }
        
        .atiOverlay {
            background-color: var(--overlayBackgroundColor, unset);
            box-sizing: border-box;
            display: inline-block;
            outline: var(--overlayBorder, 0);
            overflow: visible;
            position: absolute;
            scroll-behavior: smooth;
            z-index: 9998;
            
        }
    
        .atiOverlayParagraph {
            background-color: rgba(255, 255, 255, 1);
            border: ${paragraphBorder} solid black;
            box-sizing: border-box;
            color: rgba(0, 0, 0, 1);
            font-family: Arial, sans-serif;
            font-size: 1rem;
            line-height: 1.2;
            margin: ${paragraphMargin};
            overflow: auto;
            max-height: 98%;
            max-width: 100%;
            padding: 1px;
            position: relative;
            white-space: normal;
            z-index: 9999;
        }
        
        .atiEmphasised {
            font-weight: bold;
        }
        
        .atiVisuallyHidden { 
            clip-path: inset(50%); 
            height: 1px; 
            overflow: hidden; 
            position: absolute; 
            white-space: nowrap; 
            width: 1px; 
        }
    `;
    document.body.appendChild(css);
})();