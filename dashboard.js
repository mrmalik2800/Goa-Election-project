// ======================================================
// GOA VOTER INTELLIGENCE SYSTEM
// dashboard.js
// ======================================================

// Global Data
let voters = [];
let filtered = [];

// Load data straight from the server (the single source of truth)
async function loadData() {
    voters = await fetchVoters();
    filtered = [...voters];
    loadDashboard();
}

loadData();

// ======================================================
// DASHBOARD
// ======================================================

function loadDashboard() {
    updateKPIs();
    loadVillages();
    loadBooths();
    drawChart();

    document.getElementById("familyContainer").innerHTML = `
        <div class="empty-hint">Search a House Number to View Family Details</div>
    `;
}

// ======================================================
// KPI
// ======================================================

function updateKPIs(){
    document.getElementById("totalVoters").innerHTML = voters.length;

    document.getElementById("withUs").innerHTML =
        voters.filter(x => x.Leaning === "With Us").length;

    document.getElementById("withoutUs").innerHTML =
        voters.filter(x => x.Leaning === "Without Us").length;

    document.getElementById("neutral").innerHTML =
        voters.filter(x => x.Leaning === "Neutral").length;

    document.getElementById("flagCount").innerHTML =
        voters.filter(x => x.Flag === "Yes").length;

    document.getElementById("followCount").innerHTML =
        voters.filter(x => x.Follow_Up === "Yes").length;

    document.getElementById("verifiedCount").innerHTML =
        voters.filter(x => String(x.Data_Verification_Status).toLowerCase() === "verified").length;

    let houses = [...new Set(voters.map(x => String(x["House No"]).trim()))];
    document.getElementById("houseCount").innerHTML = houses.length;
}

// ======================================================
// CLICKABLE KPI CARDS -> VOTER LIST MODAL
// ======================================================

function showKPIModal(kind){
    let list = [];
    let title = "Voters";

    if (kind === "all")        { list = voters; title = "All Voters"; }
    if (kind === "withus")     { list = voters.filter(v => v.Leaning === "With Us"); title = "With Us"; }
    if (kind === "withoutus")  { list = voters.filter(v => v.Leaning === "Without Us"); title = "Without Us"; }
    if (kind === "neutral")    { list = voters.filter(v => v.Leaning === "Neutral"); title = "Neutral"; }
    if (kind === "flagged")    { list = voters.filter(v => v.Flag === "Yes"); title = "Flagged Voters"; }
    if (kind === "followup")   { list = voters.filter(v => v.Follow_Up === "Yes"); title = "Follow Up Voters"; }
    if (kind === "verified")   { list = voters.filter(v => String(v.Data_Verification_Status).toLowerCase() === "verified"); title = "Verified Voters"; }
    if (kind === "houses") {
        // one row per unique house
        let seen = new Set();
        list = voters.filter(v => {
            let h = String(v["House No"]).trim();
            if (seen.has(h)) return false;
            seen.add(h);
            return true;
        });
        title = "Houses";
    }

    openVoterListModal(title, list);
}

// ======================================================
// FILTERS
// ======================================================

function loadVillages(){
    let village = document.getElementById("village");
    let list = [...new Set(voters.map(x => x.Villages))].sort();
    list.forEach(v => {
        let option = document.createElement("option");
        option.value = v;
        option.innerHTML = v;
        village.appendChild(option);
    });
}

function loadBooths(){
    let booth = document.getElementById("booth");
    let list = [...new Set(voters.map(x => x["Booth no."]))].sort();
    list.forEach(v => {
        let option = document.createElement("option");
        option.value = v;
        option.innerHTML = v;
        booth.appendChild(option);
    });
}

// ======================================================
// EXACT HOUSE SEARCH
// ======================================================

function searchHouse(){
    let house = document.getElementById("house").value.trim();
    let village = document.getElementById("village").value;
    let booth = document.getElementById("booth").value;
    let gender = document.getElementById("gender").value;
    let age = document.getElementById("age").value;

    filtered = voters.filter(function(v){
        let ok = true;

        if (house !== "") {
            ok = ok && String(v["House No"]).trim() === house;
        }
        if (village !== "All") {
            ok = ok && v.Villages === village;
        }
        if (booth !== "All") {
            ok = ok && String(v["Booth no."]) === booth;
        }
        if (gender !== "All") {
            ok = ok && v.Gender === gender;
        }
        if (age !== "") {
            ok = ok && Number(v.Age) >= Number(age);
        }
        return ok;
    });

    showFamilies();
}

// ======================================================
// RESET
// ======================================================

function resetSearch(){
    document.getElementById("house").value = "";
    document.getElementById("age").value = "";
    document.getElementById("gender").value = "All";
    document.getElementById("booth").value = "All";
    document.getElementById("village").value = "All";

    filtered = [...voters];

    document.getElementById("familyContainer").innerHTML = `
        <div class="empty-hint">Search a House Number to View Family Details</div>
    `;
}

// ======================================================
// FAMILY CARDS
// ======================================================

function showFamilies(){
    let container = document.getElementById("familyContainer");
    container.innerHTML = "";

    if (filtered.length === 0) {
        container.innerHTML = `<div class="empty-hint empty-hint-error">No Records Found</div>`;
        return;
    }

    // Group by House Number
    let houses = {};
    filtered.forEach(function(v){
        let key = String(v["House No"]).trim();
        if (!houses[key]) houses[key] = [];
        houses[key].push(v);
    });

    Object.keys(houses).forEach(function(house){
        let members = houses[house];
        let village = members[0].Villages;
        let booth = members[0]["Booth no."];

        let html = `
        <div class="family-card">
            <div class="family-title">
                🪪 EPIC No : ${members[0]["EPIC No"] || "-"} &nbsp;|&nbsp; 🏠 House No : ${house}<br>
                Village : ${village}<br>
                Booth : ${booth}<br>
                Total Members : ${members.length}
            </div>
        `;

        members.forEach(function(person){
            html += personCard(person);
        });

        html += `
            <center>
                <button class="btn btn-blue" onclick="printFamily('${house}')">🖨 Print Family</button>
            </center>
        </div>
        `;

        container.innerHTML += html;
    });
}

// ======================================================
// PERSON CARD
// ======================================================

function personCard(person){
    let color = "#ffc107";
    if (person.Leaning === "With Us") color = "#28a745";
    if (person.Leaning === "Without Us") color = "#dc3545";

    let epic = person["EPIC No"];

    return `
    <div class="person-card">
        <div>
            <h2>${person.Name}</h2>
            <p><b>Father / Husband :</b> ${person["Father / Husband Name"] || ""}</p>
            <p><b>Age :</b> ${person.Age}</p>
            <p><b>Gender :</b> ${person.Gender}</p>
            <p><b>EPIC :</b> ${epic}</p>
            <p><b>Status :</b> ${person.Status}</p>
        </div>
        <div>
            <div class="person-photo">PHOTO</div><br>
            <span class="status-pill" style="background:${color}">${person.Leaning}</span>
        </div>
    </div>

    <div class="action-row">
        <button class="btn btn-green" onclick="changeSupport('${epic}','With Us')">WITH US</button>
        <button class="btn btn-red" onclick="changeSupport('${epic}','Without Us')">WITHOUT US</button>
        <button class="btn btn-yellow" onclick="changeSupport('${epic}','Neutral')">NEUTRAL</button>
        <button class="btn btn-red" onclick="flagPerson('${epic}')">🚩 FLAG</button>
        <button class="btn btn-blue" onclick="followPerson('${epic}')">📞 FOLLOW UP</button>
    </div>

    <textarea id="remark_${epic}" class="remark-box" placeholder="Enter Remarks">${person.Remarks || ""}</textarea><br><br>
    <button class="btn btn-blue" onclick="saveRemark('${epic}')">💾 Save Remarks</button>
    <hr>
    `;
}

// ======================================================
// ACTIONS - each of these updates the in-memory list AND
// saves the change to the server so it's included in the
// Excel export.
// ======================================================

async function changeSupport(epic, status){
    let voter = voters.find(x => x["EPIC No"] === epic);
    voter.Leaning = status;
    updateKPIs();
    searchHouse();
    drawChart();
    await updateVoter(epic, { Leaning: status });
    toast("Support updated to \"" + status + "\"");
}

async function flagPerson(epic){
    let voter = voters.find(x => x["EPIC No"] === epic);
    voter.Flag = "Yes";
    updateKPIs();
    await updateVoter(epic, { Flag: "Yes" });
    toast("Person flagged");
}

async function followPerson(epic){
    let voter = voters.find(x => x["EPIC No"] === epic);
    voter.Follow_Up = "Yes";
    updateKPIs();
    await updateVoter(epic, { Follow_Up: "Yes" });
    toast("Follow up added");
}

async function saveRemark(epic){
    let voter = voters.find(x => x["EPIC No"] === epic);
    let text = document.getElementById("remark_" + epic).value;
    voter.Remarks = text;
    await updateVoter(epic, { Remarks: text });
    toast("Remarks saved");
}

// ======================================================
// PRINT FAMILY
// ======================================================

function printFamily(house){
    let content = document.body.innerHTML;
    let printData = document.querySelector("#familyContainer").innerHTML;
    document.body.innerHTML = printData;
    window.print();
    document.body.innerHTML = content;
    location.reload();
}

// ======================================================
// CHART.JS DASHBOARD
// ======================================================

let supportChart = null;
let boothChart = null;
let villageChart = null;
let genderChart = null;

const CHART_OPTS_BASE = {
    responsive: true,
    maintainAspectRatio: false
};

function drawChart(){
    drawSupportChart();
    drawBoothChart();
    drawVillageChart();
    drawGenderChart();
}

function drawSupportChart(){
    let ctx = document.getElementById("supportChart");
    if (!ctx) return;
    if (supportChart) supportChart.destroy();

    let withUs = voters.filter(v => v.Leaning === "With Us").length;
    let withoutUs = voters.filter(v => v.Leaning === "Without Us").length;
    let neutral = voters.filter(v => v.Leaning === "Neutral").length;

    supportChart = new Chart(ctx, {
        type: "doughnut",
        data: {
            labels: ["With Us", "Without Us", "Neutral"],
            datasets: [{
                data: [withUs, withoutUs, neutral],
                backgroundColor: ["#28a745", "#dc3545", "#ffc107"],
                borderWidth: 2
            }]
        },
        options: Object.assign({}, CHART_OPTS_BASE, {
            plugins: { legend: { position: "bottom" }, title: { display: true, text: "Support Overview" } }
        })
    });
}

function drawBoothChart(){
    let canvas = document.getElementById("boothChart");
    if (!canvas) return;
    if (boothChart) boothChart.destroy();

    let map = {};
    voters.forEach(v => {
        let b = v["Booth no."];
        map[b] = (map[b] || 0) + 1;
    });

    boothChart = new Chart(canvas, {
        type: "bar",
        data: {
            labels: Object.keys(map),
            datasets: [{ label: "Voters", data: Object.values(map), backgroundColor: "#0074cc" }]
        },
        options: Object.assign({}, CHART_OPTS_BASE, {
            plugins: { legend: { display: false }, title: { display: true, text: "Voters per Booth" } }
        })
    });
}

function drawVillageChart(){
    let canvas = document.getElementById("villageChart");
    if (!canvas) return;
    if (villageChart) villageChart.destroy();

    let map = {};
    voters.forEach(v => {
        let village = v.Villages;
        map[village] = (map[village] || 0) + 1;
    });

    villageChart = new Chart(canvas, {
        type: "bar",
        data: {
            labels: Object.keys(map),
            datasets: [{ label: "Population", data: Object.values(map), backgroundColor: "#003366" }]
        },
        options: Object.assign({}, CHART_OPTS_BASE, {
            plugins: { legend: { display: false }, title: { display: true, text: "Population per Village" } }
        })
    });
}

function drawGenderChart(){
    let canvas = document.getElementById("genderChart");
    if (!canvas) return;
    if (genderChart) genderChart.destroy();

    let male = voters.filter(v => String(v.Gender).toLowerCase() === "male").length;
    let female = voters.filter(v => String(v.Gender).toLowerCase() === "female").length;

    genderChart = new Chart(canvas, {
        type: "pie",
        data: {
            labels: ["Male", "Female"],
            datasets: [{ data: [male, female], backgroundColor: ["#007bff", "#ff4081"] }]
        },
        options: Object.assign({}, CHART_OPTS_BASE, {
            plugins: { legend: { position: "bottom" }, title: { display: true, text: "Gender Split" } }
        })
    });
}
