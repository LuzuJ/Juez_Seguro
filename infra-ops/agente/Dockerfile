# Agente self-hosted de Azure Pipelines (Linux) para El Juez Seguro.
#
# Provee la capacidad de ejecución del CI sin depender de los agentes hospedados
# de Microsoft (mientras llega el parallelism grant). El pipeline instala por su
# cuenta Go/Node/Rust (tareas GoTool/NodeTool + rustup), así que aquí solo van las
# dependencias base que esos pasos necesitan: shell, curl/git, jq, ICU (runtime
# del agente .NET) y un toolchain C mínimo para `cargo install cargo-audit`.
FROM ubuntu:22.04

ENV DEBIAN_FRONTEND=noninteractive
RUN apt-get update && apt-get install -y --no-install-recommends \
        ca-certificates curl git jq tar gzip unzip \
        libicu70 \
        build-essential pkg-config libssl-dev \
    && rm -rf /var/lib/apt/lists/*

# Rust toolchain: la etapa Rust del pipeline invoca `rustup`/`cargo` directamente
# (a diferencia de Go/Node, que usan tareas que descargan su toolchain). Se instala
# en una ruta del sistema y se añade al PATH para que esos pasos lo encuentren.
ENV RUSTUP_HOME=/usr/local/rustup \
    CARGO_HOME=/usr/local/cargo \
    PATH=/usr/local/cargo/bin:$PATH
# Reintentos: las descargas de rustup/toolchain pueden cortarse por red transitoria.
RUN for intento in 1 2 3 4 5; do \
        curl --proto '=https' --tlsv1.2 --retry 5 --retry-delay 3 -sSf https://sh.rustup.rs \
          | sh -s -- -y --no-modify-path --profile minimal \
            --default-toolchain stable --component rustfmt \
        && break || { echo "rustup intento ${intento} falló; reintentando..."; sleep 5; }; \
    done \
    && rustup --version && cargo --version

# Usuario sin privilegios para ejecutar el agente: las instalaciones de arriba
# (apt, rustup) sí necesitan root durante el build, pero el proceso final no.
RUN useradd --create-home --shell /bin/bash agente \
    && chown -R agente:agente /usr/local/rustup /usr/local/cargo

WORKDIR /azp
COPY start.sh .
RUN chmod +x start.sh && chown -R agente:agente /azp

# El proceso final corre como 'agente' (sin privilegios), no como root.
USER agente
ENTRYPOINT ["./start.sh"]
