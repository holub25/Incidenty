const form = document.getElementById("form");
const sendToApi = true;

const saveLocalBtn = document.getElementById("saveButton");
const sendApiBtn = document.getElementById("sendButton");

const loadIncidentsBtn = document.getElementById("loadIncidentsBtn");
//const incidentTableBody = document.getElementById("incidentTableBody");
const incidentList = document.getElementById("incidentList");
const searchInput = document.getElementById("searchInput");
const incidentSuggestions = document.getElementById("incidentSuggestions");

let showAll = false;

saveLocalBtn.addEventListener("click", async function () {
    const incident = await prpareIncident();

    if(!incident){
        return;
    }

    saveIncident(incident);
    console.log("Incident uložen lokálně:", incident);
    alert("Incident byl uložen lokálně.");
});

sendApiBtn.addEventListener("click", async function(){
    const incident = await prpareIncident();

    if(!incident){
        return;
    }

    if(sendToApi){
        try {
            const response = await fetch(
                "http://wa3lm.dev.spsejecna.net/incident/api.php",
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify(incident)
                }
            );

            console.log("Status code:", response.status);

            if(!response.ok){
                throw new Error("Chyba od serveru");
            }
        
            const data = await response.json();
            console.log("API response:", data);
            alert("Incident byl odeslan na server");

        } catch (error) {
            console.log("API FAIL → ukládám lokálně");

            incident.pending = true;

            saveIncident(incident);

            alert("Server nedostupný. Incident uložen lokálně.");

            console.log("Fetch chyba:", error);
        }
    }else{
        console.log("Test režim");
    }

})

function getLocalIncident(){
    let incidents = localStorage.getItem("incidents");

    if(incidents === null){
        return [];
    }

    incidents = JSON.parse(incidents);

    return incidents.map(function (item){
        return{
            reporterName: item.reporterName || "",
            reporterEmail: item.reporterEmail || "",
            category: item.category || "",
            location: item.location || "",
            description: item.description || "",
            imageBase64: item.imageBase64 || "",
            source: "localStorage"
        }
    });
}

async function getApiIncidents(){
    /*try{
        const response = await fetch("http://wa3lm.dev.spsejecna.net/incident/select.php", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                select: [
                    "id",
                    "reporter_name",
                    "reporter_email",
                    "category",
                    "location",
                    "description",
                    "created_at"
                ]
            })
        });
        console.log("STATUS:", response.status);

        const data = await response.json();
        console.log("DATA:", data);

        return data.map(function (item){
            return {
                reporterName: item.reporter_name || "",
                reporterEmail: item.reporter_email || "",
                category: item.category || "",
                location: item.location || "",
                description: item.description || "",
                createdAt: item.created_at || "",
                source: "API"
            };
        });
    }catch(error){
        console.log("Nepodařilo se načíst API incidenty:", error);
        return [];
    }*/
   try {
        const response = await fetch("http://wa3lm.dev.spsejecna.net/incident/select.php", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                select: [
                    "id",
                    "reporter_name",
                    "reporter_email",
                    "category",
                    "location",
                    "description",
                    "created_at"
                ],
                orderBy: {
                    column: "created_at",
                    direction: "DESC"
                },
                limit: 2000,
                offset: 0
            })
        });

        console.log("API STATUS:", response.status);

        const text = await response.text();
        console.log("RAW API TEXT:", text);

        let data;
        try {
            data = JSON.parse(text);
        } catch (e) {
            console.log("Odpověď není validní JSON");
            return [];
        }

        console.log("RAW API DATA:", data);

        const rows = Array.isArray(data)
            ? data
            : Array.isArray(data.data)
                ? data.data
                : Array.isArray(data.rows)
                    ? data.rows
                    : [];

        if (rows.length === 0) {
            console.log("API nevrátilo žádné řádky nebo má jinou strukturu.");
            return [];
        }

        return rows.map(function (item) {
            return {
                reporterName: item.reporter_name || "",
                reporterEmail: item.reporter_email || "",
                category: item.category || "",
                location: item.location || "",
                description: item.description || "",
                createdAt: item.created_at || "",
                source: "API"
            };
        });

    } catch (error) {
        console.log("Nepodařilo se načíst API incidenty:", error);
        return [];
    }
}
const toggleBtn = document.getElementById("toggleBtn");

toggleBtn.addEventListener("click", function() {
    showAll = !showAll;
    if(showAll){
        toggleBtn.textContent = "Skrýt";
    }else{
        toggleBtn.textContent = "Zobrazit vše";
    }

    renderIncidents(allIncidents);
});

function renderIncidents(incidents){
    incidentList.innerHTML = "";

    

    if(incidents.length === 0){
        incidentList.innerHTML = `
            <p>Žádné incidenty</p>
        `;
        return;
    }

    //const visibleIncidents = incidents.slice(0, 5);

    let visibleIncidents;

    if(showAll){
        visibleIncidents = incidents;
    }else{
        visibleIncidents = incidents.slice(0, 5);
    }

    visibleIncidents.forEach(function (incident){
        /*const row = document.createElement("tr");

        row.innerHTML = `
            <td>${incident.reporterName}</td>
            <td>${incident.reporterEmail}</td>
            <td>${incident.category}</td>
            <td>${incident.location}</td>
            <td>${incident.description}</td>
            <td>${incident.source}</td>
        `;

        incidentTableBody.appendChild(row);*/

        const card = document.createElement("div");
        card.className = "incident-card";

        let shortDescription = incident.description;
        if(shortDescription.length> 100){
            shortDescription = shortDescription.slice(0,100) + "...";
        }

        let imageHtml;

        if(incident.imageBase64){
            imageHtml = `<img src="${incident.imageBase64}" alt="Fotka incidentu" class="incident-image">`;
        }else{
            imageHtml = `<div class = "incident-image no-image-box">Bez Fotky</div>`;
        }

        card.innerHTML = `
            <div class="incident-left">
                ${imageHtml}
            </div>
            <div class="incident-right">
                <div class="incident-top">
                    <h3>${incident.reporterName}</h3>
                    <span class="incident-category">${incident.category}</span>
                </div>

                <p><strong>Email:</strong> ${incident.reporterEmail}</p>
                <p><strong>Místo:</strong> ${incident.location}</p>
                <p><strong>Popis:</strong> ${shortDescription}</p>
                <p><strong>Zdroj:</strong> ${incident.source}</p>
            </div>
        `;

        incidentList.appendChild(card);

    });
}

function fillSugest(incidents){
    incidentSuggestions.innerHTML= "";

    const values = new Set();

    incidents.forEach(function (incident){
        if (incident.reporterName) values.add(incident.reporterName);
        if (incident.location) values.add(incident.location);
        if (incident.category) values.add(incident.category);
        if (incident.createdAt) values.add(incident.createdAt);
    });

    values.forEach(function(value){
        const option = document.createElement("option");
        option.value = value;
        incidentSuggestions.appendChild(option);
    });
}

let allIncidents = [];

async function loadIncidents(){
    allIncidents = [];

    const localIncidents = getLocalIncident();
    const apiIncidents = await getApiIncidents();

    console.log("LOCAL INCIDENTS:", localIncidents);
    console.log("API INCIDENTS:", apiIncidents);

    allIncidents = localIncidents.concat(apiIncidents);

    renderIncidents(allIncidents);
    fillSugest(allIncidents);
}

loadIncidentsBtn.addEventListener("click", loadIncidents);

searchInput.addEventListener("input", function (){
    const value = searchInput.value.trim().toLowerCase();

    const filtred = allIncidents.filter(function (incident){
        return(
            incident.reporterName.toLowerCase().includes(value) ||
            incident.reporterEmail.toLowerCase().includes(value) ||
            incident.category.toLowerCase().includes(value) ||
            incident.location.toLowerCase().includes(value) ||
            incident.description.toLowerCase().includes(value) ||
            (incident.createdAt || "").toLowerCase().includes(value)
        );
    });

    renderIncidents(filtred);
});


const imageInput = document.getElementById("image");
const preview = document.getElementById("preview");

async function prpareIncident(){
    const name = document.getElementById("name").value.trim();
    const email = document.getElementById("email").value.trim();
    const category  = document.getElementById("category").value;
    const place = document.getElementById("place").value.trim();
    const description = document.getElementById("popis").value.trim();
    const img = document.getElementById("image").files;

    if (name.length < 1) {
        alert("Zadej jméno.");
        return;
    }

    if (email.length < 1 || !email.includes("@")) {
        alert("Zadej platný email.");
        return;
    }

    if (category === "") {
        alert("Vyber kategorii.");
        return;
    }

    if (description.length < 10) {
        alert("Popis musí mít aspoň 10 znaků.");
        return;
    }

    if (img.length === 0) {
        alert("Vyber alespoň jednu fotku.");
        return;
    }

    if (img.length > 3) {
        alert("Můžeš vybrat maximálně 3 fotky.");
        return;
    }
    const baseImages = [];

    for(let i = 0;i< img.length;i++){
        const base = await resizeImage(img[i])
        baseImages.push(base);
    }
    const incident = {
        reporterName: name,
        reporterEmail: email,
        category: category,
        location: place,
        description: description,
        imageBase64: baseImages[0]
    }
    return incident;
}

function showImage(){
    preview.innerHTML = "";

    const filesImg = imageInput.files;

    if(filesImg.length > 3){
        alert("Maximálně 3 fotky");
        imageInput.value = "";
        return;
    }

    for(let i = 0;i< filesImg.length; i++){
        const fileImg = filesImg[i];

        if(!fileImg.type.startsWith("image/")){
            alert("Soubor není obrázek");
            continue;
        }

        const img = document.createElement("img");
        img.src = URL.createObjectURL(fileImg);

        preview.appendChild(img);
    }
}

imageInput.addEventListener("change", showImage);

function fileToBase(file){
    return new Promise((resolve, reject) => {
        const reader = new FileReader();

        reader.readAsDataURL(file);

        reader.onload = function () {
            resolve(reader.result);
        };

        reader.onerror = function () {
            reject("Chyba při načítání obrázku.");
        };
    })
}

function resizeImage(file, maxSizeMB){
    return new Promise((resolve, reject) => {

        const reader = new FileReader();
        reader.onload = function () {
            const image = new Image();

            image.onload = function () {
                let width = image.width;
                let height = image.height;

                const maxWidth = 1600;

                if(width > maxWidth){
                    const ratio = maxWidth / width;
                    width = maxWidth;
                    height = height * ratio;
                }

                const canvas = document.createElement("canvas");
                const ctx = canvas.getContext("2d");

                canvas.width = width;
                canvas.height = height;

                ctx.drawImage(image, 0, 0, width, height);

                let quality = 0.9;
                let base64 = canvas.toDataURL("image/jpeg", quality);

                while (base64.length / 1024 / 1024 > maxSizeMB && quality > 0.1) {
                    quality -= 0.1;
                    base64 = canvas.toDataURL("image/jpeg", quality);
                }

                resolve(base64);
            };
            image.src = reader.result;
        };

        reader.onerror = reject;
        reader.readAsDataURL(file);
    })
}

function saveIncident(incident){
    let incidents = localStorage.getItem("incidents");

    if(incidents === null){
        incidents = [];
    }else{
        incidents = JSON.parse(incidents);
    }

    incidents.push(incident);

    localStorage.setItem("incidents", JSON.stringify(incidents));
}



