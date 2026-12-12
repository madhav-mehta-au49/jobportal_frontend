# Production Server Deployment Guide

## 🖥️ Server Information

**Server IP**: `46.17.172.171`  
**SSH Port**: `65002`  
**User**: `u402421085`  
**Backend Path**: `/home/u402421085/jobportalbackend`  
**Database**: MySQL/MariaDB

---

## 🔐 SSH Connection

### Connect to Production Server

```bash
ssh -p 65002 u402421085@46.17.172.171
```

**Password**: [Contact admin for password]

### Keep Connection Alive (Optional)

If connection times out, add to `~/.ssh/config`:

```
Host joblumin-prod
    HostName 46.17.172.171
    Port 65002
    User u402421085
    ServerAliveInterval 60
    ServerAliveCountMax 3
```

Then connect with:
```bash
ssh joblumin-prod
```

---

## 📦 Backend Code Deployment

### 1. Navigate to Backend Directory

```bash
cd /home/u402421085/jobportalbackend
```

### 2. Check Current Branch and Status

```bash
git status
git branch
```

### 3. Pull Latest Changes from GitLab

```bash
# Stash any local changes first (if needed)
git stash

# Pull latest code from main branch
git pull origin main

# If you had stashed changes, reapply them
git stash pop
```

### 4. Handle Merge Conflicts (if any)

```bash
# If conflicts occur during pull:
git status  # See conflicted files

# Manually resolve conflicts in files, then:
git add .
git commit -m "Resolved merge conflicts"
```

### 5. Install Dependencies (if composer.json changed)

```bash
composer install --no-dev --optimize-autoloader
```

### 6. Run Migrations (if database schema changed)

```bash
php artisan migrate --force
```

### 7. Clear Caches

```bash
php artisan config:clear
php artisan cache:clear
php artisan route:clear
php artisan view:clear
php artisan optimize
```

### 8. Set Permissions (if needed)

```bash
chmod -R 775 storage bootstrap/cache
chown -R u402421085:u402421085 storage bootstrap/cache
```

### 9. Restart PHP-FPM (if needed)

```bash
# Check if you have systemctl access
sudo systemctl restart php8.2-fpm

# Or check with hosting provider for restart method
```

---

## 🗄️ Database Connection

### Database Credentials

**Database Name**: `u402421085_jobportal`  
**Database User**: `u402421085_jobportal_user`  
**Database Password**: `<redacted-password>`  
**Host**: `localhost` (from server) or `46.17.172.171` (remote)  
**Port**: `3306`

### Method 1: Connect via SSH Tunnel (Recommended)

Create SSH tunnel from local machine:

```bash
# Open SSH tunnel (keep this running in separate terminal)
ssh -p 65002 -L 3307:localhost:3306 u402421085@46.17.172.171

# Now connect to local port 3307 which forwards to remote MySQL
mysql -h 127.0.0.1 -P 3307 -u u402421085_jobportal_user -p
# Enter password: <redacted-password>
```

### Method 2: Direct MySQL Connection from Server

SSH into server first, then:

```bash
mysql -u u402421085_jobportal_user -p u402421085_jobportal
# Enter password: <redacted-password>
```

### Method 3: Using MySQL Workbench via SSH Tunnel

1. Open MySQL Workbench
2. Create New Connection:
   - **Connection Name**: Joblumin Production
   - **Connection Method**: Standard TCP/IP over SSH
   - **SSH Hostname**: `46.17.172.171:65002`
   - **SSH Username**: `u402421085`
   - **SSH Password**: [Server password]
   - **MySQL Hostname**: `127.0.0.1`
   - **MySQL Server Port**: `3306`
   - **Username**: `u402421085_jobportal_user`
   - **Password**: `<redacted-password>`
3. Test Connection
4. Click OK to save

### Method 4: Using DBeaver

1. Create New Database Connection → MySQL
2. Go to **SSH** tab:
   - Enable "Use SSH Tunnel"
   - **Host/IP**: `46.17.172.171`
   - **Port**: `65002`
   - **User**: `u402421085`
   - **Authentication**: Password
3. Go to **Main** tab:
   - **Host**: `localhost`
   - **Port**: `3306`
   - **Database**: `u402421085_jobportal`
   - **Username**: `u402421085_jobportal_user`
   - **Password**: `<redacted-password>`
4. Test Connection

---

## 📊 Common Database Operations

### Select Database

```sql
USE u402421085_jobportal;
```

### Check Tables

```sql
SHOW TABLES;
```

### Check Job Categories

```sql
SELECT id, name, slug, parent_id, sort_order, is_active 
FROM job_categories 
ORDER BY parent_id, sort_order;
```

### Check Jobs by Category

```sql
SELECT 
    jl.id, 
    jl.title, 
    jl.category_id,
    jc.name as category_name
FROM job_listings jl
LEFT JOIN job_categories jc ON jl.category_id = jc.id
WHERE jl.status = 'active'
ORDER BY jl.category_id;
```

### Update Job Category

```sql
UPDATE job_listings 
SET category_id = 1 
WHERE id = 34;
```

### Insert New Category

```sql
INSERT INTO job_categories (name, slug, description, parent_id, sort_order, is_active) 
VALUES ('Java Developer', 'java-developer', 'Java development roles', 1, 1, 1);
```

### Check Category Hierarchy

```sql
SELECT 
    c.id,
    c.name,
    c.parent_id,
    p.name as parent_name,
    c.jobs_count
FROM job_categories c
LEFT JOIN job_categories p ON c.parent_id = p.id
ORDER BY c.parent_id, c.sort_order;
```

---

## 🔄 Complete Deployment Workflow

### Scenario 1: Backend Code Update Only

```bash
# 1. SSH into server
ssh -p 65002 u402421085@46.17.172.171

# 2. Navigate to backend
cd /home/u402421085/jobportalbackend

# 3. Check git status
git status

# 4. Stash if needed
git stash

# 5. Pull latest code
git pull origin main

# 6. Clear caches
php artisan config:clear
php artisan cache:clear
php artisan optimize

# 7. Exit
exit
```

### Scenario 2: Database Migration Required

```bash
# 1-5. Same as above

# 6. Run migrations
php artisan migrate --force

# 7. Clear caches
php artisan config:clear
php artisan cache:clear
php artisan optimize

# 8. Exit
exit
```

### Scenario 3: Bulk Data Update via SQL

```bash
# Option A: Execute SQL directly
ssh -p 65002 u402421085@46.17.172.171

mysql -u u402421085_jobportal_user -p u402421085_jobportal

# Run your SQL commands
UPDATE job_listings SET category_id = 1 WHERE id IN (34, 106);
exit;

exit;  # Exit SSH

# Option B: Upload and execute SQL file
# Create local SQL file first: bulk_update.sql
# Then upload and execute:

scp -P 65002 bulk_update.sql u402421085@46.17.172.171:~/

ssh -p 65002 u402421085@46.17.172.171

mysql -u u402421085_jobportal_user -p u402421085_jobportal < ~/bulk_update.sql

exit;
```

---

## 🛠️ Troubleshooting

### Issue: Git Pull Fails with Conflicts

```bash
# Check what files have conflicts
git status

# Option 1: Keep remote changes (discard local)
git reset --hard origin/main

# Option 2: Keep local changes
git stash
git pull origin main
git stash pop
# Manually resolve conflicts, then:
git add .
git commit -m "Resolved conflicts"
```

### Issue: Permission Denied

```bash
# Check current permissions
ls -la storage/

# Fix permissions
chmod -R 775 storage bootstrap/cache
chown -R u402421085:u402421085 storage bootstrap/cache
```

### Issue: MySQL Connection Refused

```bash
# Check if MySQL is running
systemctl status mysql

# Check MySQL port
netstat -tulpn | grep 3306

# Check if user has access
mysql -u u402421085_jobportal_user -p -e "SHOW DATABASES;"
```

### Issue: Changes Not Reflecting

```bash
# Clear all Laravel caches
php artisan config:clear
php artisan cache:clear
php artisan route:clear
php artisan view:clear
php artisan optimize

# Check .env file
cat .env | grep APP_ENV
# Should show: APP_ENV=production

# Restart PHP-FPM
sudo systemctl restart php8.2-fpm
```

---

## 📝 Quick Reference Commands

### SSH & Navigation
```bash
ssh -p 65002 u402421085@46.17.172.171          # Connect
cd /home/u402421085/jobportalbackend            # Backend dir
pwd                                              # Current directory
ls -la                                           # List files
```

### Git Operations
```bash
git status                                       # Check status
git log --oneline -5                             # Recent commits
git pull origin main                             # Pull latest
git stash                                        # Stash changes
git stash pop                                    # Apply stashed
```

### Laravel Commands
```bash
php artisan migrate --force                      # Run migrations
php artisan cache:clear                          # Clear cache
php artisan config:clear                         # Clear config
php artisan optimize                             # Optimize app
php artisan route:list                           # List routes
```

### MySQL Commands
```bash
mysql -u u402421085_jobportal_user -p           # Connect
USE u402421085_jobportal;                        # Select DB
SHOW TABLES;                                     # List tables
DESCRIBE table_name;                             # Table structure
SELECT COUNT(*) FROM job_listings;               # Count records
```

### File Operations
```bash
cat file.php                                     # View file
nano file.php                                    # Edit file
tail -f storage/logs/laravel.log                 # Watch logs
grep -r "search_term" .                          # Search in files
```

---

## 🔒 Security Best Practices

1. **Never commit sensitive data** to Git repository
2. **Always use `.env`** for credentials, never hardcode
3. **Use SSH keys** instead of passwords (recommended)
4. **Backup database** before major changes
5. **Test locally** before deploying to production
6. **Use transactions** for bulk SQL updates
7. **Monitor logs** after deployment: `tail -f storage/logs/laravel.log`

---

## 📋 Pre-Deployment Checklist

- [ ] Code tested locally
- [ ] Database backup created (if schema changes)
- [ ] Migrations tested on staging/local
- [ ] `.env` file checked for correct production values
- [ ] Dependencies updated (`composer.lock` committed)
- [ ] Git branch is `main` or correct release branch
- [ ] No debug code or `dd()` statements left
- [ ] API endpoints tested with production URLs
- [ ] Frontend `.env.local` points to production API

---

## 📞 Emergency Contacts

**Server Provider**: [Contact hosting support]  
**Database Admin**: [DBA contact]  
**DevOps**: [Your team contact]  

**Backend Repository**: https://gitlab.com/[your-repo]/jobportalbackend  
**API Base URL**: https://api.joblumin.com/api  
**Frontend URL**: https://www.joblumin.com

---

## 📚 Additional Resources

- Laravel Deployment: https://laravel.com/docs/10.x/deployment
- MySQL Documentation: https://dev.mysql.com/doc/
- SSH Tunneling Guide: https://www.ssh.com/academy/ssh/tunneling

---

**Last Updated**: 2 December 2025  
**Document Version**: 1.0
