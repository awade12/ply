# Runs a private RustFS in Docker, so files can be added to issues while working on Ply.
set -e
name="ply-storage"
if docker container inspect "$name" >/dev/null 2>&1; then
  docker start "$name" >/dev/null
else
  docker run -d --name "$name" -p 127.0.0.1:9020:9000 -v ply-storage:/data \
    -e RUSTFS_ACCESS_KEY=ply-dev -e RUSTFS_SECRET_KEY=ply-dev-secret -e RUSTFS_CONSOLE_ENABLE=false \
    rustfs/rustfs:1.1.0 >/dev/null
fi
echo "RustFS is ready on port 9020"
