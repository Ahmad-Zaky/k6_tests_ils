# ILS Performance Testing

- k6 Documentation [here](https://grafana.com/docs/k6/latest/)

- Use docker to run k6 by pulling it first
    ```bash
    docker pull grafana/k6
    ```

- Run `k6` on your scripts by specify your script name replaced with `<script_name>.js`
    - Add your okapi username and password for authentication, replace them with `<username>`, and `<password>`.
    - Add your okapi url here `<x-okapi-url>` to specify the okapi endpoint.
    - Add your okapi tenant here `<x-okapi-tenant>` to be used for tenant.
        ```bash
        docker run -it --rm \
            -v ./configs:/configs \
            -v ./scripts:/scripts \
            -v ./jsonoutput:/jsonoutput \
            -v ./resources:/resources \
            grafana/k6 run \
            -c /configs/config.json \
            -e USERNAME=<username> \
            -e PASSWORD=<password> \
            -e X_OKAPI_URL=<x-okapi-url> \
            -e X_OKAPI_TENANT=<x-okapi-tenant> \
            -o json=/jsonoutput/result.json \
            /scripts/<script_name>.js
        ```

- Grafana `k6` can push test run metrics in the `OpenTelemetry` (OTEL) metrics format to an `OTEL` metrics collector.
    - Add your okapi username and password for authentication, replace them with `<username>`, and `<password>`.
    - Add your okapi url here `<x-okapi-url>` to be used for url.
    - Add your okapi tenant here `<x-okapi-tenant>` to be used for tenant.
        ```bash
         docker run -it --rm \
            --add-host=host.docker.internal:host-gateway \
            -v ./configs:/configs \
            -v ./scripts:/scripts \
            -v ./jsonoutput:/jsonoutput \
            -v ./resources:/resources \
            grafana/k6 run \
            -c /configs/config.json \
            -e K6_OTEL_SERVICE_NAME=k6 \
            -e K6_OTEL_METRIC_PREFIX=k6_ \
            -e K6_OTEL_GRPC_EXPORTER_INSECURE=true \
            -e K6_OTEL_GRPC_EXPORTER_ENDPOINT=host.docker.internal:4317 \
            -e USERNAME=<username> \
            -e PASSWORD=<password> \
            -e X_OKAPI_URL=<x-okapi-url> \
            -e X_OKAPI_TENANT=<x-okapi-tenant> \
            --tag k6-test-id=medad123 \
            -o json=/jsonoutput/result.json \
            -o experimental-opentelemetry \
            /scripts/<script_name>.js
        ```

* **Samples**
    - Staging Environment for user `dev_admin` and **check in**.
        ```bash
        docker run -it --rm \
            --add-host=host.docker.internal:host-gateway \
            -v ./configs:/configs \
            -v ./scripts:/scripts \
            -v ./jsonoutput:/jsonoutput \
            -v ./resources:/resources \
            grafana/k6 run \
            -c /configs/config.json \
            -e USERNAME=dev_admin \
            -e PASSWORD=Medad_admin@123 \
            -e X_OKAPI_URL=https://okapi.medadstg.com \
            -e X_OKAPI_TENANT=medad \
            --tag k6-test-id=medad123 \
            -o json=/jsonoutput/result.json \
            /scripts/check_in.js
        ```

    - Staging Environment for user `dev_admin` and **check out**.
        ```bash
        docker run -it --rm \
            --add-host=host.docker.internal:host-gateway \
            -v ./configs:/configs \
            -v ./scripts:/scripts \
            -v ./jsonoutput:/jsonoutput \
            -v ./resources:/resources \
            grafana/k6 run \
            -c /configs/config.json \
            -e USERNAME=dev_admin \
            -e PASSWORD=Medad_admin@123 \
            -e X_OKAPI_URL=https://okapi.medadstg.com \
            -e X_OKAPI_TENANT=medad \
            --tag k6-test-id=medad123 \
            -o json=/jsonoutput/result.json \
            /scripts/check_out.js
        ```

    - Staging Environment for user `dev_admin` and **check in**, with otel metrics export.
        - you need to have `otel-collector` up and running locally.
        ```bash
        docker run -it --rm \
            --add-host=host.docker.internal:host-gateway \
            -v ./configs:/configs \
            -v ./scripts:/scripts \
            -v ./jsonoutput:/jsonoutput \
            -v ./resources:/resources \
            grafana/k6 run \
            -c /configs/config.json \
            -e K6_OTEL_SERVICE_NAME=k6 \
            -e K6_OTEL_METRIC_PREFIX=k6_ \
            -e K6_OTEL_GRPC_EXPORTER_INSECURE=true \
            -e K6_OTEL_GRPC_EXPORTER_ENDPOINT=host.docker.internal:4317 \
            -e USERNAME=dev_admin \
            -e PASSWORD=Medad_admin@123 \
            -e X_OKAPI_URL=https://okapi.medadstg.com \
            -e X_OKAPI_TENANT=medad \
            --tag k6-test-id=medad123 \
            -o json=/jsonoutput/result.json \
            -o experimental-opentelemetry \
            /scripts/check_in.js
        ```

    - Staging Environment for user `dev_admin` and **check out**, with otel metrics export.
        - you need to have `otel-collector` up and running locally.
        ```bash
         docker run -it --rm \
            --add-host=host.docker.internal:host-gateway \
            -v ./configs:/configs \
            -v ./scripts:/scripts \
            -v ./jsonoutput:/jsonoutput \
            -v ./resources:/resources \
            grafana/k6 run \
            -c /configs/config.json \
            -e K6_OTEL_SERVICE_NAME=k6 \
            -e K6_OTEL_METRIC_PREFIX=k6_ \
            -e K6_OTEL_GRPC_EXPORTER_INSECURE=true \
            -e K6_OTEL_GRPC_EXPORTER_ENDPOINT=host.docker.internal:4317 \
            -e USERNAME=dev_admin \
            -e PASSWORD=Medad_admin@123 \
            -e X_OKAPI_URL=https://okapi.medadstg.com \
            -e X_OKAPI_TENANT=medad \
            --tag k6-test-id=medad123 \
            -o json=/jsonoutput/result.json \
            -o experimental-opentelemetry \
            /scripts/check_out.js
        ```

    - Staging Environment for user `azaky123` and **check in**.
        ```bash
            docker run -it --rm \
                --add-host=host.docker.internal:host-gateway \
                -v ./configs:/configs \
                -v ./scripts:/scripts \
                -v ./jsonoutput:/jsonoutput \
                -v ./resources:/resources \
                grafana/k6 run \
                -c /configs/config.json \
                -e USERNAME=azaky123 \
                -e PASSWORD=Zaky.admin.123 \
                -e X_OKAPI_URL=https://okapi.medadstg.com \
                -e X_OKAPI_TENANT=medad \
                --tag k6-test-id=medad123 \
                -o json=/jsonoutput/result.json \
                /scripts/check_in.js
        ```

    - Staging Environment for user `azaky123` and **check out**.
        ```bash
        docker run -it --rm \
            --add-host=host.docker.internal:host-gateway \
            -v ./configs:/configs \
            -v ./scripts:/scripts \
            -v ./jsonoutput:/jsonoutput \
            -v ./resources:/resources \
            grafana/k6 run \
            -c /configs/config.json \
            -e USERNAME=azaky123 \
            -e PASSWORD=Zaky.admin.123 \
            -e X_OKAPI_URL=https://okapi.medadstg.com \
            -e X_OKAPI_TENANT=medad \
            --tag k6-test-id=medad123 \
            -o json=/jsonoutput/result.json \
            /scripts/check_in.js
        ```


    - QA Environment for user `mpl_admin` and **check in**.
        ```bash
        docker run -it --rm \
            --add-host=host.docker.internal:host-gateway \
            -v ./configs:/configs \
            -v ./scripts:/scripts \
            -v ./jsonoutput:/jsonoutput \
            -v ./resources:/resources \
            grafana/k6 run \
            -c /configs/config.json \
            -e USERNAME=mpl_admin \
            -e PASSWORD=Mpl_Aas@4770477 \
            -e X_OKAPI_URL=https://okapi.qa.medad.com \
            -e X_OKAPI_TENANT=mpl \
            --tag k6-test-id=medad123 \
            -o json=/jsonoutput/result.json \
            /scripts/check_in.js
        ```

    - QA Environment for user `mpl_admin` and **check out**.
        ```bash
        docker run -it --rm \
            --add-host=host.docker.internal:host-gateway \
            -v ./configs:/configs \
            -v ./scripts:/scripts \
            -v ./jsonoutput:/jsonoutput \
            -v ./resources:/resources \
            grafana/k6 run \
            -c /configs/config.json \
            -e USERNAME=mpl_admin \
            -e PASSWORD=Mpl_Aas@4770477 \
            -e X_OKAPI_URL=https://okapi.qa.medad.com \
            -e X_OKAPI_TENANT=mpl \
            --tag k6-test-id=medad123 \
            -o json=/jsonoutput/result.json \
            /scripts/check_out.js
        ```

    - QA Environment for user `mpl_admin` and **check in**, with otel metrics export.
        - you need to have `otel-collector` up and running locally.
        ```bash
         docker run -it --rm \
            --add-host=host.docker.internal:host-gateway \
            -v ./configs:/configs \
            -v ./scripts:/scripts \
            -v ./jsonoutput:/jsonoutput \
            -v ./resources:/resources \
            grafana/k6 run \
            -c /configs/config.json \
            -e K6_OTEL_SERVICE_NAME=k6 \
            -e K6_OTEL_METRIC_PREFIX=k6_ \
            -e K6_OTEL_GRPC_EXPORTER_INSECURE=true \
            -e K6_OTEL_GRPC_EXPORTER_ENDPOINT=host.docker.internal:4317 \
            -e USERNAME=mpl_admin \
            -e PASSWORD=Mpl_Aas@4770477 \
            -e X_OKAPI_URL=https://okapi.qa.medad.com \
            -e X_OKAPI_TENANT=mpl \
            --tag k6-test-id=medad123 \
            -o json=/jsonoutput/result.json \
            -o experimental-opentelemetry \
            /scripts/check_in.js
        ```

    - QA Environment for user `mpl_admin` and **check out**, with otel metrics export.
        - you need to have `otel-collector` up and running locally.
        ```bash
         docker run -it --rm \
            --add-host=host.docker.internal:host-gateway \
            -v ./configs:/configs \
            -v ./scripts:/scripts \
            -v ./jsonoutput:/jsonoutput \
            -v ./resources:/resources \
            grafana/k6 run \
            -c /configs/config.json \
            -e K6_OTEL_SERVICE_NAME=k6 \
            -e K6_OTEL_METRIC_PREFIX=k6_ \
            -e K6_OTEL_GRPC_EXPORTER_INSECURE=true \
            -e K6_OTEL_GRPC_EXPORTER_ENDPOINT=host.docker.internal:4317 \
            -e USERNAME=mpl_admin \
            -e PASSWORD=Mpl_Aas@4770477 \
            -e X_OKAPI_URL=https://okapi.qa.medad.com \
            -e X_OKAPI_TENANT=mpl \
            --tag k6-test-id=medad123 \
            -o json=/jsonoutput/result.json \
            -o experimental-opentelemetry \
            /scripts/check_out.js
        ```
