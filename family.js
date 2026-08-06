// ============================================
// FAMILY SEARCH
// ============================================

let voters = [];

async function loadFamily(){
    voters = await fetchVoters();
    loadFilters();
}

loadFamily();

// ============================================
// FILTERS
// ============================================

function loadFilters(){
    let villages = [...new Set(voters.map(x => x.Villages))].sort();
    villages.forEach(v => {
        document.getElementById("village").innerHTML += `<option>${v}</option>`;
    });

    let booths = [...new Set(voters.map(x => x["Booth no."]))].sort();
    booths.forEach(v => {
        document.getElementById("booth").innerHTML += `<option>${v}</option>`;
    });
}

// ============================================
// SEARCH
// ============================================

function searchFamily(){
    let house = document.getElementById("houseNo").value.trim();
    let village = document.getElementById("village").value;
    let booth = document.getElementById("booth").value;

    let list = voters.filter(v => {
        let ok = true;
        if (house !== "") ok = ok && String(v["House No"]).trim() === house;
        if (village !== "") ok = ok && v.Villages === village;
        if (booth !== "") ok = ok && String(v["Booth no."]) === booth;
        return ok;
    });

    renderFamilies(list);
}

// ============================================
// FAMILY VIEW
// ============================================

function renderFamilies(data){
    let div = document.getElementById("familyResults");
    div.innerHTML = "";

    if (data.length === 0) {
        div.innerHTML = `<div class="family-card"><h2>No Family Found</h2></div>`;
        return;
    }

    let houses = {};
    data.forEach(v => {
        let h = String(v["House No"]).trim();
        if (!houses[h]) houses[h] = [];
        houses[h].push(v);
    });

    Object.keys(houses).forEach(function(h){
        let members = houses[h];
        let html = `
        <div class="family-card">
            <div class="family-title">
                🪪 EPIC No : ${members[0]["EPIC No"] || "-"} &nbsp;|&nbsp; 🏠 House No : ${h}<br>
                Village : ${members[0].Villages}<br>
                Booth : ${members[0]["Booth no."]}<br>
                Family Members : ${members.length}
            </div>
        `;

        members.forEach(function(p){
            let color = "#ffc107";
            if (p.Leaning == "With Us") color = "#28a745";
            if (p.Leaning == "Without Us") color = "#dc3545";

            let epic = p["EPIC No"];

            html += `
            <div class="person-card">
                <div>
                    <h2>${p.Name}</h2>
                    <p><b>Father/Husband :</b> ${p["Father / Husband Name"] || ""}</p>
                    <p><b>Age :</b> ${p.Age}</p>
                    <p><b>Gender :</b> ${p.Gender}</p>
                    <p><b>EPIC :</b> ${epic}</p>
                    <p><b>Status :</b> ${p.Status}</p>
                </div>
                <div>
                    <div class="person-photo">PHOTO</div><br>
                    <span class="status-pill" style="background:${color}">${p.Leaning}</span>
                </div>
            </div>

            <textarea id="remark_${epic}" class="remark-box" style="margin-top:10px;">${p.Remarks || ""}</textarea>
            <br><br>

            <div class="action-row">
                <button class="btn btn-green" onclick="support('${epic}','With Us')">With Us</button>
                <button class="btn btn-red" onclick="support('${epic}','Without Us')">Without Us</button>
                <button class="btn btn-yellow" onclick="support('${epic}','Neutral')">Neutral</button>
                <button class="btn btn-blue" onclick="saveRemark('${epic}')">Save Remark</button>
                <button class="btn btn-red" onclick="flag('${epic}')">Flag</button>
                <button class="btn btn-blue" onclick="follow('${epic}')">Follow Up</button>
            </div>
            <hr>
            `;
        });

        html += `
            <center><button class="btn btn-blue" onclick="window.print()">🖨 Print Family</button></center>
        </div>
        `;

        div.innerHTML += html;
    });
}

// ============================================
// ACTIONS - saved to the server (data/voters.json) so they
// show up on the Dashboard, Reports, and the Excel export.
// ============================================

async function support(epic, status){
    let voter = voters.find(x => x["EPIC No"] == epic);
    voter.Leaning = status;
    await updateVoter(epic, { Leaning: status });
    toast("Support updated to \"" + status + "\"");
}

async function saveRemark(epic){
    let voter = voters.find(x => x["EPIC No"] == epic);
    let text = document.getElementById("remark_" + epic).value;
    voter.Remarks = text;
    await updateVoter(epic, { Remarks: text });
    toast("Remark saved");
}

async function flag(epic){
    let voter = voters.find(x => x["EPIC No"] == epic);
    voter.Flag = "Yes";
    await updateVoter(epic, { Flag: "Yes" });
    toast("Person flagged");
}

async function follow(epic){
    let voter = voters.find(x => x["EPIC No"] == epic);
    voter.Follow_Up = "Yes";
    await updateVoter(epic, { Follow_Up: "Yes" });
    toast("Follow up added");
}
