# ILS Performance Testing

- k6 Documentation [here](https://grafana.com/docs/k6/latest/)

- Use docker to run k6 by pulling it first
    ```bash
    docker pull grafana/k6
    ```

- Run `k6` on your scripts by specify your script name replaced with `<script_name>.js`
    - Add your okapi token here `<x-okapi-token>` to be used for requests authentication.
    - Add your okapi url here `<x-okapi-url>` to specify the okapi endpoint.
        ```bash
        docker run -it --rm \
            -v ./scripts:/scripts \
            -v ./jsonoutput:/jsonoutput \
            grafana/k6 run \
            -e X_OKAPI_TOKEN=<x-okapi-token>
            -e X_OKAPI_URL=<x-okapi-url>
            --out json=/jsonoutput/result.json \
            /scripts/<script_name>.js
        ```

- !!! DRAFT NOT READY TO USE !!! Grafana `k6` can push test run metrics in the `OpenTelemetry` (OTEL) metrics format to an `OTEL` metrics collector.
    - Add your okapi token here `<x-okapi-token>` to be used for requests authentication.
    - Add your okapi url here `<x-okapi-url>` to be used for url.
        ```bash
        export K6_OTEL_GRPC_EXPORTER_INSECURE=true 
        export K6_OTEL_METRIC_PREFIX=k6_ 

        docker run -it --rm \
            -v ./scripts:/scripts \
            -v ./jsonoutput:/jsonoutput \
            grafana/k6 run \
            -e X_OKAPI_TOKEN=<x-okapi-token>
            -e X_OKAPI_URL=<x-okapi-url>
            --tag test-id=123 \
            -o json=/jsonoutput/result.json \
            -o experimental-opentelemetry \
            /scripts/check_in.js
        ```
