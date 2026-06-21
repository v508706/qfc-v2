import os
import hashlib
import json
import ftplib
import getpass
from ftplib import FTP_TLS
import concurrent.futures

# Configuration
# ==========================================
FTP_HOST = "ftp.ishenhealth.com"
FTP_USER = "pos@pos.smehub.in"
# If empty, script will prompt for password securely
FTP_PASS = "SMEHub@123" 
FTP_PORT = 21

# Maximum concurrent FTP connections for parallel uploads
# Keep between 3-5 to avoid being temporarily banned by shared hosting firewalls
MAX_WORKERS = 5

# The directory on the remote server where the backend files should go
# E.g., "/public_html" or "/"
REMOTE_BASE_DIR = "/"

# The local directory to upload
LOCAL_BASE_DIR = "backend"

# Directories to ignore
IGNORE_DIRS = {
    ".git", 
    "node_modules", 
    "public/uploads", # Don't overwrite uploaded images
    "__pycache__",
    "database"
}

# Specific files to ignore
IGNORE_FILES = {
    ".env", # Don't overwrite production credentials
    ".deploy_state.json",
    ".DS_Store",
    "sync_schema.php"
}

STATE_FILE = ".deploy_state.json"
# ==========================================

def get_file_hash(filepath):
    """Calculate MD5 hash of a file."""
    hasher = hashlib.md5()
    try:
        with open(filepath, 'rb') as f:
            buf = f.read(65536)
            while len(buf) > 0:
                hasher.update(buf)
                buf = f.read(65536)
        return hasher.hexdigest()
    except Exception as e:
        print(f"Error hashing {filepath}: {e}")
        return None

def load_state():
    """Load the previous deployment state."""
    if os.path.exists(STATE_FILE):
        try:
            with open(STATE_FILE, 'r') as f:
                return json.load(f)
        except Exception:
            return {}
    return {}

def save_state(state):
    """Save the current deployment state."""
    with open(STATE_FILE, 'w') as f:
        json.dump(state, f, indent=4)

def is_ignored(rel_path):
    """Check if a file or directory should be ignored."""
    parts = rel_path.replace("\\", "/").split("/")
    
    # Check ignored directories
    current_path = ""
    for part in parts[:-1]:
        current_path = f"{current_path}/{part}" if current_path else part
        if current_path in IGNORE_DIRS or part in IGNORE_DIRS:
            return True
            
    # Check ignored files
    filename = parts[-1]
    if filename in IGNORE_FILES:
        return True
        
    return False

def get_changed_files():
    """Scan local directory and find changed files."""
    print("Scanning for changed files...")
    old_state = load_state()
    new_state = {}
    changed_files = []
    
    if not os.path.exists(LOCAL_BASE_DIR):
        print(f"Error: Directory '{LOCAL_BASE_DIR}' does not exist.")
        return [], {}

    for root, dirs, files in os.walk(LOCAL_BASE_DIR):
        # Modify dirs in-place to skip ignored directories
        dirs[:] = [d for d in dirs if not is_ignored(os.path.relpath(os.path.join(root, d), LOCAL_BASE_DIR))]
        
        for file in files:
            filepath = os.path.join(root, file)
            rel_path = os.path.relpath(filepath, LOCAL_BASE_DIR).replace("\\", "/")
            
            if is_ignored(rel_path):
                continue
                
            file_hash = get_file_hash(filepath)
            if file_hash:
                new_state[rel_path] = file_hash
                if rel_path not in old_state or old_state[rel_path] != file_hash:
                    changed_files.append(rel_path)
                    
    return changed_files, new_state

def create_ftp_connection(password):
    """Create and return an authenticated FTP connection."""
    try:
        ftp = FTP_TLS()
        ftp.connect(FTP_HOST, FTP_PORT)
        ftp.login(FTP_USER, password)
        ftp.prot_p() # Secure data connection
        return ftp
    except Exception:
        # Fallback to standard FTP
        ftp = ftplib.FTP()
        ftp.connect(FTP_HOST, FTP_PORT)
        ftp.login(FTP_USER, password)
        return ftp

def ensure_remote_dir(ftp, remote_dir):
    """Create remote directories recursively if they don't exist."""
    if remote_dir == "" or remote_dir == "/":
        return
        
    parts = remote_dir.replace("\\", "/").strip("/").split("/")
    current_dir = ""
    
    for part in parts:
        current_dir = f"{current_dir}/{part}" if current_dir else part
        try:
            ftp.cwd(f"/{current_dir}")
        except ftplib.error_perm:
            try:
                ftp.mkd(f"/{current_dir}")
            except Exception as e:
                pass # Directory might exist but we couldn't CWD into it
    ftp.cwd("/")

def upload_file_task(rel_path, password):
    """Task function to be executed by the thread pool."""
    local_path = os.path.join(LOCAL_BASE_DIR, rel_path)
    
    ftp = None
    try:
        ftp = create_ftp_connection(password)
        ftp.cwd(REMOTE_BASE_DIR)
        
        # Upload
        with open(local_path, 'rb') as f:
            ftp.storbinary(f'STOR {rel_path}', f, blocksize=65536)
            
        print(f"Uploaded: {rel_path}")
        return True, rel_path
    except Exception as e:
        print(f"FAILED ({rel_path}): {e}")
        return False, rel_path
    finally:
        if ftp:
            try:
                ftp.quit()
            except Exception:
                pass

def deploy():
    print("=== QFC Parallel Deploy Script ===")
    changed_files, new_state = get_changed_files()
    
    if not changed_files:
        print("No changes detected. Everything is up to date!")
        save_state(new_state)
        return
        
    print(f"Found {len(changed_files)} files to upload.")
        
    confirm = input("\nProceed with upload? (y/n): ")
    if confirm.lower() != 'y':
        print("Deployment cancelled.")
        return
        
    password = FTP_PASS
    if not password:
        password = getpass.getpass(prompt=f"Enter FTP password for {FTP_USER}@{FTP_HOST}: ")

    print("\nPreparing remote directories...")
    try:
        # Single connection to pre-create all necessary directories sequentially
        # This prevents race conditions where multiple threads try to MKD the same dir
        ftp = create_ftp_connection(password)
        ftp.cwd(REMOTE_BASE_DIR)
        
        ensured_dirs = set()
        for rel_path in changed_files:
            remote_path = f"{REMOTE_BASE_DIR.rstrip('/')}/{rel_path}"
            remote_dir = os.path.dirname(remote_path).strip("/")
            
            if remote_dir not in ensured_dirs:
                ensure_remote_dir(ftp, remote_dir)
                ensured_dirs.add(remote_dir)
                
        ftp.quit()
        print("Remote directories prepared.")
    except Exception as e:
        print(f"Failed during directory preparation: {e}")
        return

    print(f"\nStarting parallel uploads ({MAX_WORKERS} workers)...")
    
    uploaded_count = 0
    failed_files = []
    
    # Use ThreadPoolExecutor for concurrent uploads
    with concurrent.futures.ThreadPoolExecutor(max_workers=MAX_WORKERS) as executor:
        # Submit all tasks
        future_to_path = {executor.submit(upload_file_task, rel_path, password): rel_path for rel_path in changed_files}
        
        # Process results as they complete
        for future in concurrent.futures.as_completed(future_to_path):
            success, rel_path = future.result()
            if success:
                uploaded_count += 1
            else:
                failed_files.append(rel_path)
                
    print(f"\nDeployment complete! Uploaded {uploaded_count}/{len(changed_files)} files.")
    
    if failed_files:
        print("\nThe following files failed to upload:")
        for f in failed_files:
            print(f" - {f}")
        
        # Only save state for files that actually succeeded
        # Revert the state for failed files to the old hash so they get retried next time
        old_state = load_state()
        for f in failed_files:
            if f in old_state:
                new_state[f] = old_state[f]
            else:
                del new_state[f]
                
    save_state(new_state)

if __name__ == "__main__":
    deploy()
