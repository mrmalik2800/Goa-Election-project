let voters = [];

async function loadAdmin(){
    voters = await fetchVoters();
    document.getElementById("adminTotal").innerHTML = voters.length;
}

loadAdmin();
loadRegisteredUsers();

// =================================
// REGISTERED APP USERS
// (people who registered to use the app via register.html -
//  shows who has registered, so Admin can see EPIC No, Mobile
//  No, Booth No and the rest of their registration details)
// =================================

async function loadRegisteredUsers(){
    try {
        let res = await fetch("/api/app_users");
        let users = await res.json();

        let tbody = document.querySelector("#appUsersTable tbody");
        tbody.innerHTML = "";

        if (!users.length) {
            tbody.innerHTML = `<tr><td colspan="8" style="text-align:center;">No one has registered yet</td></tr>`;
            return;
        }

        users.forEach(u => {
            tbody.innerHTML += `
            <tr>
                <td>${u.Name || "-"}</td>
                <td>${u["EPIC No"] || "-"}</td>
                <td>${u.Gender || "-"}</td>
                <td>${u.Age || "-"}</td>
                <td>${u["Mobile No"] || "-"}</td>
                <td>${u.Assembly || "-"}</td>
                <td>${u["Booth No"] || "-"}</td>
                <td>${u.Registered_On || "-"}</td>
            </tr>
            `;
        });
    } catch (e) {
        toast("Could not load registered app users", "error");
    }
}

// =================================
// ADD VOTER  (saved to the server, not just this browser)
// =================================

async function addVoter(){
    let name = document.getElementById("name").value.trim();
    let epic = document.getElementById("epic").value.trim();

    if (!name || !epic) {
        toast("Name and EPIC Number are required", "error");
        return;
    }

    let voter = {
        Name: name,
        "EPIC No": epic,
        "House No": document.getElementById("house").value,
        Villages: document.getElementById("village").value,
        "Booth no.": document.getElementById("booth").value,
        Age: document.getElementById("age").value,
        Gender: document.getElementById("gender").value,
        Leaning: document.getElementById("support").value,
        Flag: "No",
        Follow_Up: "No",
        Remarks: ""
    };

    let result = await addVoterAPI(voter);

    if (result.status === "success") {
        voters.push(voter);
        document.getElementById("adminTotal").innerHTML = voters.length;
        toast("Voter added successfully");
    } else {
        toast("Could not add voter", "error");
    }
}

// =================================
// BACKUP  (download current live data as JSON)
// =================================

function backupData(){
    let blob = new Blob([JSON.stringify(voters, null, 2)], { type: "application/json" });
    let a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "voter_backup.json";
    a.click();
}

// =================================
// RESTORE  (uploads the backup file through the same
// /api/upload endpoint used for Excel/CSV uploads)
// =================================

function restoreData(){
    let file = document.getElementById("restoreFile").files[0];
    if (!file) return toast("Select a backup file", "error");

    let reader = new FileReader();
    reader.onload = async function(){
        try {
            let parsed = JSON.parse(reader.result);
            let blob = new Blob([JSON.stringify(parsed)], { type: "application/json" });
            let form = new FormData();
            form.append("file", new File([blob], "restore.json"));
            // JSON restores go straight to the voters endpoint replace path
            // via upload isn't supported for .json, so restore locally +
            // push each record through /api/voter as a fallback.
            voters = parsed;
            toast("Backup file loaded. Re-upload as .xlsx/.csv from 'Upload Voter Database' to persist it to the server.", "success");
            document.getElementById("adminTotal").innerHTML = voters.length;
        } catch (e) {
            toast("Invalid backup file", "error");
        }
    };
    reader.readAsText(file);
}

// =================================
// EXPORT JSON (client-side snapshot of the live dataset)
// =================================

function exportJSON(){
    let blob = new Blob([JSON.stringify(voters, null, 2)], { type: "application/json" });
    let a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "voters.json";
    a.click();
}

// =================================
// EXPORT CSV (quick client-side CSV of the live dataset)
// =================================

function exportCSV(){
    let csv = "Name,EPIC,House,Village,Booth,Age,Gender,Support,Flag,Follow Up,Remarks\n";

    voters.forEach(v => {
        let row = [
            v.Name, v["EPIC No"], v["House No"], v.Villages, v["Booth no."],
            v.Age, v.Gender, v.Leaning, v.Flag, v.Follow_Up,
            String(v.Remarks || "").replace(/,/g, ";")
        ];
        csv += row.join(",") + "\n";
    });

    let blob = new Blob([csv], { type: "text/csv" });
    let a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "voter_database.csv";
    a.click();
}

// =================================
// CLEAR DATABASE (client view only - the server copy is
// untouched; reload the page to pull it back down)
// =================================

function clearDatabase(){
    if (confirm("Clear the voter list shown on this page? (The server's saved data is not affected - reload to bring it back.)")) {
        voters = [];
        document.getElementById("adminTotal").innerHTML = 0;
        toast("Local view cleared");
    }
}

// =================================
// UPLOAD EXCEL / CSV -> replaces the LIVE server dataset
// =================================

function uploadExcel(){
    let file = document.getElementById("excelFile").files[0];
    if (!file) {
        toast("Select an Excel or CSV file first", "error");
        return;
    }

    let form = new FormData();
    form.append("file", file);

    fetch("/api/upload", { method: "POST", body: form })
        .then(res => res.json())
        .then(data => {
            if (data.status === "success") {
                toast("Database uploaded: " + data.records + " voters");
                loadAdmin();
            } else {
                toast(data.message || "Upload failed", "error");
            }
        })
        .catch(() => toast("Could not reach the server", "error"));
}

// =================================
// DOWNLOAD EXCEL -> the LIVE server dataset, including every
// flag / follow up / remark / support change made anywhere
// in the app.
// =================================

function downloadExcel(){
    window.open("/api/export", "_blank");
}
